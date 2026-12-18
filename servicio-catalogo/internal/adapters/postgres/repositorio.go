// Package postgres es el adaptador de RepositorioProductos sobre PostgreSQL (Supabase en PROD).
package postgres

import (
	"context"
	"embed"
	"errors"
	"fmt"
	"io/fs"
	"regexp"
	"sort"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/utem-arquitectura-software-2026/servicio-catalogo/internal/domain"
)

//go:embed migraciones/*.sql
var migraciones embed.FS

// identificador limita el nombre de esquema: se interpola en SQL, así que no admite comillas ni espacios.
var identificador = regexp.MustCompile(`^[a-z_][a-z0-9_]{0,62}$`)

// MaxConexiones es bajo a propósito: Supabase comparte un límite de conexiones entre las cinco células.
const MaxConexiones = 4

// Repositorio implementa ports.RepositorioProductos con consultas parametrizadas.
type Repositorio struct {
	pool    *pgxpool.Pool
	esquema string
}

// Conectar crea el pool a partir de las variables PG* estándar (PGHOST, PGSSLMODE, PGSSLROOTCERT, ...).
func Conectar(ctx context.Context, esquema string) (*Repositorio, error) {
	if !identificador.MatchString(esquema) {
		return nil, fmt.Errorf("esquema inválido %q", esquema)
	}
	cfg, err := pgxpool.ParseConfig("")
	if err != nil {
		return nil, fmt.Errorf("configuración PG*: %w", err)
	}
	cfg.MaxConns = MaxConexiones
	cfg.MinConns = 0
	cfg.MaxConnIdleTime = 5 * time.Minute
	cfg.ConnConfig.ConnectTimeout = 2 * time.Second
	cfg.ConnConfig.RuntimeParams["application_name"] = "servicio-catalogo"
	pool, err := pgxpool.NewWithConfig(ctx, cfg)
	if err != nil {
		return nil, fmt.Errorf("pool: %w", err)
	}
	return &Repositorio{pool: pool, esquema: esquema}, nil
}

// Cerrar libera el pool.
func (r *Repositorio) Cerrar() { r.pool.Close() }

// Listo comprueba la conexión (lo usa /ready).
func (r *Repositorio) Listo(ctx context.Context) error { return r.pool.Ping(ctx) }

const columnas = "id, nombre, descripcion, precio, moneda, actualizado_en, categoria"

func escanear(row pgx.Row) (domain.Producto, error) {
	var p domain.Producto
	err := row.Scan(&p.ID, &p.Nombre, &p.Descripcion, &p.Precio, &p.Moneda, &p.ActualizadoEn, &p.Categoria)
	return p, err
}

// Listar devuelve todos los productos ordenados por id.
func (r *Repositorio) Listar(ctx context.Context) ([]domain.Producto, error) {
	rows, err := r.pool.Query(ctx, "SELECT "+columnas+" FROM "+r.esquema+".productos ORDER BY id")
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []domain.Producto{}
	for rows.Next() {
		p, err := escanear(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, p)
	}
	return out, rows.Err()
}

// Obtener busca por id con una consulta parametrizada ($1): el id nunca se concatena.
func (r *Repositorio) Obtener(ctx context.Context, id string) (domain.Producto, error) {
	p, err := escanear(r.pool.QueryRow(ctx, "SELECT "+columnas+" FROM "+r.esquema+".productos WHERE id = $1", id))
	if errors.Is(err, pgx.ErrNoRows) {
		return domain.Producto{}, domain.ErrNoEncontrado
	}
	return p, err
}

// CambiarPrecio es solo para pruebas y demos: la API no escribe.
func (r *Repositorio) CambiarPrecio(ctx context.Context, id string, precio int64) error {
	_, err := r.pool.Exec(ctx, "UPDATE "+r.esquema+".productos SET precio = $2, actualizado_en = now() WHERE id = $1", id, precio)
	return err
}

// Migrar aplica en orden las migraciones pendientes, una sola instancia a la vez (advisory lock).
func (r *Repositorio) Migrar(ctx context.Context) ([]string, error) {
	nombres, err := fs.Glob(migraciones, "migraciones/*.sql")
	if err != nil {
		return nil, err
	}
	sort.Strings(nombres)
	conn, err := r.pool.Acquire(ctx)
	if err != nil {
		return nil, err
	}
	defer conn.Release()
	const candado = 6_100_001 // número fijo de la célula A
	if _, err := conn.Exec(ctx, "SELECT pg_advisory_lock($1)", candado); err != nil {
		return nil, err
	}
	defer func() { _, _ = conn.Exec(context.Background(), "SELECT pg_advisory_unlock($1)", candado) }()
	ddl := "CREATE SCHEMA IF NOT EXISTS " + r.esquema + "; CREATE TABLE IF NOT EXISTS " + r.esquema +
		".migraciones (version text PRIMARY KEY, aplicada_en timestamptz NOT NULL DEFAULT now())"
	if _, err := conn.Exec(ctx, ddl); err != nil {
		return nil, err
	}
	aplicadas := []string{}
	for _, n := range nombres {
		version := strings.TrimSuffix(strings.TrimPrefix(n, "migraciones/"), ".sql")
		var existe bool
		if err := conn.QueryRow(ctx, "SELECT EXISTS (SELECT 1 FROM "+r.esquema+".migraciones WHERE version = $1)", version).Scan(&existe); err != nil {
			return aplicadas, err
		}
		if existe {
			continue
		}
		sqlBytes, _ := migraciones.ReadFile(n)
		sql := strings.ReplaceAll(string(sqlBytes), "{{esquema}}", r.esquema)
		tx, err := conn.Begin(ctx)
		if err != nil {
			return aplicadas, err
		}
		if _, err := tx.Exec(ctx, sql); err != nil {
			_ = tx.Rollback(ctx)
			return aplicadas, fmt.Errorf("migración %s: %w", version, err)
		}
		if _, err := tx.Exec(ctx, "INSERT INTO "+r.esquema+".migraciones (version) VALUES ($1)", version); err != nil {
			_ = tx.Rollback(ctx)
			return aplicadas, err
		}
		if err := tx.Commit(ctx); err != nil {
			return aplicadas, err
		}
		aplicadas = append(aplicadas, version)
	}
	return aplicadas, nil
}

// EliminarEsquema existe solo para limpiar esquemas temporales de prueba.
func (r *Repositorio) EliminarEsquema(ctx context.Context) error {
	if !strings.HasPrefix(r.esquema, "prueba_") {
		return errors.New("solo se eliminan esquemas prueba_*")
	}
	_, err := r.pool.Exec(ctx, "DROP SCHEMA IF EXISTS "+r.esquema+" CASCADE")
	return err
}
