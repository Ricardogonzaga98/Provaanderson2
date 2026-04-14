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

async function filmeExiste(id) {
  if (id == null) {
    return true;
  }
  const [c] = await pool.query("SELECT 1 FROM filmes WHERE filme = ?", [id]);
  return c.length > 0;
}

async function clienteExiste(id) {
  if (id == null) {
    return true;
  }
  const s = String(id).trim();
  if (!/^\d+$/.test(s) || s.length === 0 || s.length > 18) {
    return false;
  }
  const [c] = await pool.query("SELECT 1 FROM clientes WHERE cliente = ?", [s]);
  return c.length > 0;
}

function parseLocacaoParam(s) {
  const t = String(s || "").trim();
  if (t.length === 0) {
    return null;
  }
  const n = Number(t);
  if (!Number.isFinite(n)) {
    return null;
  }
  return n;
}

function normalizarLocacao(body, comPk) {
  if (!body || typeof body !== "object") {
    return null;
  }
  let locacao;
  if (comPk) {
    if (
      body.locacao === undefined ||
      body.locacao === null ||
      body.locacao === ""
    ) {
      return null;
    }
    locacao = Number(body.locacao);
    if (!Number.isFinite(locacao)) {
      return null;
    }
  } else {
    locacao = undefined;
  }
  let filme =
    body.filme === undefined || body.filme === null || body.filme === ""
      ? null
      : Number(body.filme);
  if (filme != null && !Number.isInteger(filme)) {
    return null;
  }
  let cliente =
    body.cliente === undefined || body.cliente === null || body.cliente === ""
      ? null
      : String(body.cliente).trim();
  if (cliente != null) {
    if (!/^\d+$/.test(cliente) || cliente.length > 18) {
      return null;
    }
  }
  if (body.emissao === undefined || body.emissao === null) {
    return null;
  }
  const emissao = String(body.emissao).trim();
  if (!emissao) {
    return null;
  }
  let devolucao =
    body.devolucao === undefined ||
    body.devolucao === null ||
    body.devolucao === ""
      ? null
      : String(body.devolucao).trim();
  if (devolucao === "") {
    devolucao = null;
  }
  let valor =
    body.valor === undefined || body.valor === null || body.valor === ""
      ? null
      : String(body.valor).trim();
  if (valor != null && valor.length > 20) {
    return null;
  }
  return { locacao, filme, cliente, emissao, devolucao, valor };
}

function linhaLocacao(row) {
  const o = {
    locacao: row.locacao,
    filme: row.filme,
    cliente: row.cliente == null ? null : String(row.cliente),
    emissao:
      row.emissao instanceof Date ? row.emissao.toISOString() : row.emissao,
    devolucao:
      row.devolucao == null
        ? null
        : row.devolucao instanceof Date
          ? row.devolucao.toISOString()
          : row.devolucao,
    valor: row.valor,
  };
  return o;
}

router.get("/", async (req, res) => {
  try {
    if (req.query.nome != null && String(req.query.nome).length > 0) {
      const n = "%" + String(req.query.nome) + "%";
      const [rows] = await pool.query(
        `SELECT l.locacao, l.filme, l.cliente, l.emissao, l.devolucao, l.valor
        FROM locacoes l
        LEFT JOIN filmes f ON f.filme = l.filme
        LEFT JOIN clientes c ON c.cliente = l.cliente
        WHERE f.nome LIKE ? OR c.nome LIKE ?
        ORDER BY l.locacao`,
        [n, n],
      );
      return res.json(rows.map(linhaLocacao));
    }
    const [rows] = await pool.query(
      "SELECT locacao, filme, cliente, emissao, devolucao, valor FROM locacoes ORDER BY locacao",
    );
    return res.json(rows.map(linhaLocacao));
  } catch (err) {
    return sqlErro(res, err);
  }
});

router.get("/:locacao", async (req, res) => {
  const loc = parseLocacaoParam(req.params.locacao);
  if (loc == null) {
    return res.status(400).json({ erro: "json" });
  }
  try {
    const [rows] = await pool.query(
      "SELECT locacao, filme, cliente, emissao, devolucao, valor FROM locacoes WHERE locacao = ?",
      [loc],
    );
    if (rows.length === 0) {
      return res.status(404).json({ erro: "nao" });
    }
    return res.json(linhaLocacao(rows[0]));
  } catch (err) {
    return sqlErro(res, err);
  }
});

router.post("/", async (req, res) => {
  const v = normalizarLocacao(req.body, true);
  if (!v || v.locacao === undefined) {
    return res.status(400).json({ erro: "validacao" });
  }
  try {
    if (!(await filmeExiste(v.filme))) {
      return res.status(400).json({ erro: "filme" });
    }
    if (!(await clienteExiste(v.cliente))) {
      return res.status(400).json({ erro: "cliente" });
    }
    await pool.query(
      "INSERT INTO locacoes (locacao, filme, cliente, emissao, devolucao, valor) VALUES (?,?,?,?,?,?)",
      [v.locacao, v.filme, v.cliente, v.emissao, v.devolucao, v.valor],
    );
    const [rows] = await pool.query(
      "SELECT locacao, filme, cliente, emissao, devolucao, valor FROM locacoes WHERE locacao = ?",
      [v.locacao],
    );
    res.set("Location", "/locacoes/" + rows[0].locacao);
    return res.status(201).json(linhaLocacao(rows[0]));
  } catch (err) {
    return sqlErro(res, err);
  }
});

router.put("/:locacao", async (req, res) => {
  const loc = parseLocacaoParam(req.params.locacao);
  if (loc == null) {
    return res.status(400).json({ erro: "json" });
  }
  const v = normalizarLocacao(req.body, false);
  if (!v) {
    return res.status(400).json({ erro: "validacao" });
  }
  try {
    if (!(await filmeExiste(v.filme))) {
      return res.status(400).json({ erro: "filme" });
    }
    if (!(await clienteExiste(v.cliente))) {
      return res.status(400).json({ erro: "cliente" });
    }
    const [r] = await pool.query(
      "UPDATE locacoes SET filme=?, cliente=?, emissao=?, devolucao=?, valor=? WHERE locacao=?",
      [v.filme, v.cliente, v.emissao, v.devolucao, v.valor, loc],
    );
    if (r.affectedRows === 0) {
      return res.status(404).json({ erro: "nao" });
    }
    const [rows] = await pool.query(
      "SELECT locacao, filme, cliente, emissao, devolucao, valor FROM locacoes WHERE locacao = ?",
      [loc],
    );
    return res.json(linhaLocacao(rows[0]));
  } catch (err) {
    return sqlErro(res, err);
  }
});

router.delete("/:locacao", async (req, res) => {
  const loc = parseLocacaoParam(req.params.locacao);
  if (loc == null) {
    return res.status(400).json({ erro: "json" });
  }
  try {
    const [r] = await pool.query("DELETE FROM locacoes WHERE locacao = ?", [
      loc,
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
