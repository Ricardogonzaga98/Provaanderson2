CREATE DATABASE IF NOT EXISTS locadora CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE locadora;

DROP TABLE IF EXISTS locacoes;

DROP TABLE IF EXISTS filmes;

DROP TABLE IF EXISTS clientes;

DROP TABLE IF EXISTS estilos;

CREATE TABLE estilos (
  estilo TINYINT NOT NULL AUTO_INCREMENT,
  nome CHAR(15) NOT NULL,
  PRIMARY KEY (estilo)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE clientes (
  cliente DECIMAL(18, 0) NOT NULL,
  nome CHAR(30) NOT NULL,
  endereco CHAR(40) NULL,
  fone CHAR(15) NOT NULL,
  PRIMARY KEY (cliente)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE filmes (
  filme INT NOT NULL AUTO_INCREMENT,
  estilo TINYINT NULL,
  nome CHAR(30) NOT NULL,
  ano CHAR(4) NOT NULL,
  duracao CHAR(3) NOT NULL,
  foto CHAR(45) NOT NULL,
  sinopse TEXT NULL,
  video CHAR(45) NULL,
  PRIMARY KEY (filme),
  CONSTRAINT fk_filmes_estilo FOREIGN KEY (estilo) REFERENCES estilos (estilo) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE locacoes (
  locacao DOUBLE NOT NULL,
  filme INT NULL,
  cliente DECIMAL(18, 0) NULL,
  emissao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  devolucao TIMESTAMP NULL,
  valor DECIMAL(10, 2) NULL,
  PRIMARY KEY (locacao),
  CONSTRAINT fk_loc_filme FOREIGN KEY (filme) REFERENCES filmes (filme) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_loc_cliente FOREIGN KEY (cliente) REFERENCES clientes (cliente) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

INSERT INTO
  estilos (nome)
VALUES
  ('Acao'),
  ('Drama');

INSERT INTO
  clientes (cliente, nome, endereco, fone)
VALUES
  (1, 'Cliente Um', 'Rua A', '44999990001');

INSERT INTO
  filmes (estilo, nome, ano, duracao, foto, sinopse, video)
VALUES
  (
    1,
    'Exemplo',
    '2020',
    '120',
    'foto.jpg',
    'Sinopse.',
    'clip.mp4'
  );

INSERT INTO
  locacoes (
    locacao,
    filme,
    cliente,
    emissao,
    devolucao,
    valor
  )
VALUES
  (1, 1, 1, NOW(), NULL, 15.5);