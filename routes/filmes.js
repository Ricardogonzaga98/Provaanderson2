const express = require("express");
const pool = require("../db");

const router = express.Router();

function sqlErro(res, err) {
  if (err.errno === 1451) {
    return res.status(409).json({ erro: "fk" });
  }
  if (err.errno === 1452) {
    return res.status(400).json({ erro: "estilo" });
  }
  return res.status(500).json({ erro: "banco" });
}

async function estiloExiste(estilo) {
  if (estilo == null) {
    return true;
  }
  const [c] = await pool.query("SELECT 1 FROM estilos WHERE estilo = ?", [
    estilo,
  ]);
  return c.length > 0;
}

function normalizarFilme(body) {
  if (!body || typeof body !== "object") {
    return null;
  }
  const rawEstilo = body.estilo;
  const estiloNulo =
    rawEstilo === undefined || rawEstilo === null || rawEstilo === "";
  const f = {
    estilo: estiloNulo ? null : Number(rawEstilo),
    nome: body.nome != null ? String(body.nome).trim() : "",
    ano: body.ano != null ? String(body.ano).trim() : "",
    duracao: body.duracao != null ? String(body.duracao).trim() : "",
    foto: body.foto != null ? String(body.foto).trim() : "",
    sinopse:
      body.sinopse === undefined || body.sinopse === null
        ? null
        : String(body.sinopse).trim(),
    video:
      body.video === undefined || body.video === null
        ? null
        : String(body.video).trim(),
  };
  if (f.estilo != null && !Number.isInteger(f.estilo)) {
    return null;
  }
  if (f.sinopse === "") {
    f.sinopse = null;
  }
  if (f.video === "") {
    f.video = null;
  }
  if (!f.nome || f.nome.length > 30) {
    return null;
  }
  if (!f.ano || f.ano.length > 4) {
    return null;
  }
  if (!f.duracao || f.duracao.length > 3) {
    return null;
  }
  if (!f.foto || f.foto.length > 45) {
    return null;
  }
  if (f.video != null && f.video.length > 45) {
    return null;
  }
  return f;
}

function mapearLinha(row) {
  return {
    filme: row.filme,
    estilo: row.estilo,
    nome: row.nome,
    ano: row.ano,
    duracao: row.duracao,
    foto: row.foto,
    sinopse: row.sinopse,
    video: row.video,
  };
}

router.get("/", async (req, res) => {
  try {
    if (req.query.nome != null && String(req.query.nome).length > 0) {
      const [rows] = await pool.query(
        `SELECT filme, estilo,
          TRIM(nome) AS nome, TRIM(ano) AS ano, TRIM(duracao) AS duracao,
          TRIM(foto) AS foto,
          IFNULL(NULLIF(TRIM(sinopse), ''), NULL) AS sinopse,
          IFNULL(NULLIF(TRIM(video), ''), NULL) AS video
        FROM filmes WHERE nome LIKE ? ORDER BY filme`,
        ["%" + String(req.query.nome) + "%"],
      );
      return res.json(rows.map(mapearLinha));
    }
    const [rows] = await pool.query(
      `SELECT filme, estilo,
        TRIM(nome) AS nome, TRIM(ano) AS ano, TRIM(duracao) AS duracao,
        TRIM(foto) AS foto,
        IFNULL(NULLIF(TRIM(sinopse), ''), NULL) AS sinopse,
        IFNULL(NULLIF(TRIM(video), ''), NULL) AS video
      FROM filmes ORDER BY filme`,
    );
    return res.json(rows.map(mapearLinha));
  } catch (err) {
    return sqlErro(res, err);
  }
});

router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ erro: "json" });
  }
  try {
    const [rows] = await pool.query(
      `SELECT filme, estilo,
        TRIM(nome) AS nome, TRIM(ano) AS ano, TRIM(duracao) AS duracao,
        TRIM(foto) AS foto,
        IFNULL(NULLIF(TRIM(sinopse), ''), NULL) AS sinopse,
        IFNULL(NULLIF(TRIM(video), ''), NULL) AS video
      FROM filmes WHERE filme = ?`,
      [id],
    );
    if (rows.length === 0) {
      return res.status(404).json({ erro: "nao" });
    }
    return res.json(mapearLinha(rows[0]));
  } catch (err) {
    return sqlErro(res, err);
  }
});

router.post("/", async (req, res) => {
  let f;
  try {
    f = normalizarFilme(req.body);
  } catch (e) {
    return res.status(400).json({ erro: "json" });
  }
  if (!f) {
    return res.status(400).json({ erro: "validacao" });
  }
  try {
    if (!(await estiloExiste(f.estilo))) {
      return res.status(400).json({ erro: "estilo" });
    }
    const [r] = await pool.query(
      "INSERT INTO filmes (estilo, nome, ano, duracao, foto, sinopse, video) VALUES (?,?,?,?,?,?,?)",
      [f.estilo, f.nome, f.ano, f.duracao, f.foto, f.sinopse, f.video],
    );
    const [rows] = await pool.query(
      `SELECT filme, estilo,
        TRIM(nome) AS nome, TRIM(ano) AS ano, TRIM(duracao) AS duracao,
        TRIM(foto) AS foto,
        IFNULL(NULLIF(TRIM(sinopse), ''), NULL) AS sinopse,
        IFNULL(NULLIF(TRIM(video), ''), NULL) AS video
      FROM filmes WHERE filme = ?`,
      [r.insertId],
    );
    res.set("Location", "/filmes/" + rows[0].filme);
    return res.status(201).json(mapearLinha(rows[0]));
  } catch (err) {
    return sqlErro(res, err);
  }
});

router.put("/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ erro: "json" });
  }
  let f;
  try {
    f = normalizarFilme(req.body);
  } catch (e) {
    return res.status(400).json({ erro: "json" });
  }
  if (!f) {
    return res.status(400).json({ erro: "validacao" });
  }
  try {
    if (!(await estiloExiste(f.estilo))) {
      return res.status(400).json({ erro: "estilo" });
    }
    const [r] = await pool.query(
      "UPDATE filmes SET estilo=?, nome=?, ano=?, duracao=?, foto=?, sinopse=?, video=? WHERE filme=?",
      [f.estilo, f.nome, f.ano, f.duracao, f.foto, f.sinopse, f.video, id],
    );
    if (r.affectedRows === 0) {
      return res.status(404).json({ erro: "nao" });
    }
    const [rows] = await pool.query(
      `SELECT filme, estilo,
        TRIM(nome) AS nome, TRIM(ano) AS ano, TRIM(duracao) AS duracao,
        TRIM(foto) AS foto,
        IFNULL(NULLIF(TRIM(sinopse), ''), NULL) AS sinopse,
        IFNULL(NULLIF(TRIM(video), ''), NULL) AS video
      FROM filmes WHERE filme = ?`,
      [id],
    );
    return res.json(mapearLinha(rows[0]));
  } catch (err) {
    return sqlErro(res, err);
  }
});

router.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ erro: "json" });
  }
  try {
    const [r] = await pool.query("DELETE FROM filmes WHERE filme = ?", [id]);
    if (r.affectedRows === 0) {
      return res.status(404).json({ erro: "nao" });
    }
    return res.status(204).send();
  } catch (err) {
    return sqlErro(res, err);
  }
});

module.exports = router;
