const express = require("express");
const pool = require("../db");

const router = express.Router();

function sqlErro(res, err) {
  if (err.errno === 1451) {
    return res.status(409).json({ erro: "fk" });
  }
  if (err.errno === 1452) {
    return res.status(400).json({ erro: "ref" });
  }
  if (err.errno === 1062) {
    return res.status(409).json({ erro: "dup" });
  }
  return res.status(500).json({ erro: "banco" });
}

function soDigitos(s) {
  return typeof s === "string" && /^\d+$/.test(s);
}

function normalizarCliente(body, comPk) {
  if (!body || typeof body !== "object") {
    return null;
  }
  let cliente = body.cliente;
  if (comPk) {
    if (cliente === undefined || cliente === null) {
      return null;
    }
    cliente = String(cliente).trim();
    if (!soDigitos(cliente) || cliente.length === 0 || cliente.length > 18) {
      return null;
    }
  } else {
    cliente = undefined;
  }
  const nome = body.nome != null ? String(body.nome).trim() : "";
  let endereco =
    body.endereco === undefined || body.endereco === null
      ? null
      : String(body.endereco).trim();
  if (endereco === "") {
    endereco = null;
  }
  const fone = body.fone != null ? String(body.fone).trim() : "";
  if (!nome || nome.length > 30) {
    return null;
  }
  if (endereco != null && endereco.length > 40) {
    return null;
  }
  if (!fone || fone.length > 15) {
    return null;
  }
  return { cliente, nome, endereco, fone };
}

function linhaCliente(row) {
  return {
    cliente: String(row.cliente),
    nome: row.nome,
    endereco: row.endereco,
    fone: row.fone,
  };
}

router.get("/", async (req, res) => {
  try {
    if (req.query.nome != null && String(req.query.nome).length > 0) {
      const [rows] = await pool.query(
        `SELECT cliente, TRIM(nome) AS nome,
          IFNULL(NULLIF(TRIM(endereco), ''), NULL) AS endereco,
          TRIM(fone) AS fone
        FROM clientes WHERE nome LIKE ? ORDER BY cliente`,
        ["%" + String(req.query.nome) + "%"],
      );
      return res.json(rows.map(linhaCliente));
    }
    const [rows] = await pool.query(
      `SELECT cliente, TRIM(nome) AS nome,
        IFNULL(NULLIF(TRIM(endereco), ''), NULL) AS endereco,
        TRIM(fone) AS fone
      FROM clientes ORDER BY cliente`,
    );
    return res.json(rows.map(linhaCliente));
  } catch (err) {
    return sqlErro(res, err);
  }
});

router.get("/:id", async (req, res) => {
  const id = String(req.params.id || "").trim();
  if (!soDigitos(id) || id.length === 0 || id.length > 18) {
    return res.status(400).json({ erro: "json" });
  }
  try {
    const [rows] = await pool.query(
      `SELECT cliente, TRIM(nome) AS nome,
        IFNULL(NULLIF(TRIM(endereco), ''), NULL) AS endereco,
        TRIM(fone) AS fone
      FROM clientes WHERE cliente = ?`,
      [id],
    );
    if (rows.length === 0) {
      return res.status(404).json({ erro: "nao" });
    }
    return res.json(linhaCliente(rows[0]));
  } catch (err) {
    return sqlErro(res, err);
  }
});

router.post("/", async (req, res) => {
  const v = normalizarCliente(req.body, true);
  if (!v || v.cliente === undefined) {
    return res.status(400).json({ erro: "validacao" });
  }
  try {
    await pool.query(
      "INSERT INTO clientes (cliente, nome, endereco, fone) VALUES (?,?,?,?)",
      [v.cliente, v.nome, v.endereco, v.fone],
    );
    const [rows] = await pool.query(
      `SELECT cliente, TRIM(nome) AS nome,
        IFNULL(NULLIF(TRIM(endereco), ''), NULL) AS endereco,
        TRIM(fone) AS fone
      FROM clientes WHERE cliente = ?`,
      [v.cliente],
    );
    res.set("Location", "/clientes/" + rows[0].cliente);
    return res.status(201).json(linhaCliente(rows[0]));
  } catch (err) {
    return sqlErro(res, err);
  }
});

router.put("/:id", async (req, res) => {
  const id = String(req.params.id || "").trim();
  if (!soDigitos(id) || id.length === 0 || id.length > 18) {
    return res.status(400).json({ erro: "json" });
  }
  const v = normalizarCliente(req.body, false);
  if (!v) {
    return res.status(400).json({ erro: "validacao" });
  }
  try {
    const [r] = await pool.query(
      "UPDATE clientes SET nome=?, endereco=?, fone=? WHERE cliente=?",
      [v.nome, v.endereco, v.fone, id],
    );
    if (r.affectedRows === 0) {
      return res.status(404).json({ erro: "nao" });
    }
    const [rows] = await pool.query(
      `SELECT cliente, TRIM(nome) AS nome,
        IFNULL(NULLIF(TRIM(endereco), ''), NULL) AS endereco,
        TRIM(fone) AS fone
      FROM clientes WHERE cliente = ?`,
      [id],
    );
    return res.json(linhaCliente(rows[0]));
  } catch (err) {
    return sqlErro(res, err);
  }
});

router.delete("/:id", async (req, res) => {
  const id = String(req.params.id || "").trim();
  if (!soDigitos(id) || id.length === 0 || id.length > 18) {
    return res.status(400).json({ erro: "json" });
  }
  try {
    const [r] = await pool.query("DELETE FROM clientes WHERE cliente = ?", [
      id,
    ]);
    if (r.affectedRows === 0) {
      return res.status(404).json({ erro: "nao" });
    }
    return res.status(204).send();
  } catch (err) {
    return sqlErro(res, err);
  }
});

module.exports = router;
