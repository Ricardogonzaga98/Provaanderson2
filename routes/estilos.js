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

router.get("/", async (req, res) => {
  try {
    if (req.query.nome != null && String(req.query.nome).length > 0) {
      const [rows] = await pool.query(
        "SELECT estilo, TRIM(nome) AS nome FROM estilos WHERE nome LIKE ? ORDER BY estilo",
        ["%" + String(req.query.nome) + "%"],
      );
      return res.json(rows);
    }
    const [rows] = await pool.query(
      "SELECT estilo, TRIM(nome) AS nome FROM estilos ORDER BY estilo",
    );
    return res.json(rows);
  } catch (err) {
    return sqlErro(res, err);
  }
});

router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 0 || id > 255) {
    return res.status(400).json({ erro: "json" });
  }
  try {
    const [rows] = await pool.query(
      "SELECT estilo, TRIM(nome) AS nome FROM estilos WHERE estilo = ?",
      [id],
    );
    if (rows.length === 0) {
      return res.status(404).json({ erro: "nao" });
    }
    return res.json(rows[0]);
  } catch (err) {
    return sqlErro(res, err);
  }
});

router.post("/", async (req, res) => {
  const nome =
    req.body && req.body.nome != null ? String(req.body.nome).trim() : "";
  if (!nome || nome.length > 15) {
    return res.status(400).json({ erro: "validacao" });
  }
  try {
    const [r] = await pool.query("INSERT INTO estilos (nome) VALUES (?)", [
      nome,
    ]);
    const [rows] = await pool.query(
      "SELECT estilo, TRIM(nome) AS nome FROM estilos WHERE estilo = ?",
      [r.insertId],
    );
    res.set("Location", "/estilos/" + rows[0].estilo);
    return res.status(201).json(rows[0]);
  } catch (err) {
    return sqlErro(res, err);
  }
});

router.put("/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 0 || id > 255) {
    return res.status(400).json({ erro: "json" });
  }
  const nome =
    req.body && req.body.nome != null ? String(req.body.nome).trim() : "";
  if (!nome || nome.length > 15) {
    return res.status(400).json({ erro: "validacao" });
  }
  try {
    const [r] = await pool.query(
      "UPDATE estilos SET nome = ? WHERE estilo = ?",
      [nome, id],
    );
    if (r.affectedRows === 0) {
      return res.status(404).json({ erro: "nao" });
    }
    const [rows] = await pool.query(
      "SELECT estilo, TRIM(nome) AS nome FROM estilos WHERE estilo = ?",
      [id],
    );
    return res.json(rows[0]);
  } catch (err) {
    return sqlErro(res, err);
  }
});

router.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 0 || id > 255) {
    return res.status(400).json({ erro: "json" });
  }
  try {
    const [r] = await pool.query("DELETE FROM estilos WHERE estilo = ?", [id]);
    if (r.affectedRows === 0) {
      return res.status(404).json({ erro: "nao" });
    }
    return res.status(204).send();
  } catch (err) {
    return sqlErro(res, err);
  }
});

module.exports = router;
