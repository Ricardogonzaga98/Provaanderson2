const express = require("express");
const estilos = require("./routes/estilos");
const filmes = require("./routes/filmes");
const clientes = require("./routes/clientes");
const locacoes = require("./routes/locacoes");

const app = express();
app.use(express.json());

app.use("/estilos", estilos);
app.use("/filmes", filmes);
app.use("/clientes", clientes);
app.use("/locacoes", locacoes);

app.use((err, req, res, next) => {
  if (
    err &&
    (err.type === "entity.parse.failed" || err instanceof SyntaxError)
  ) {
    return res.status(400).json({ erro: "json" });
  }
  return res.status(500).json({ erro: "banco" });
});

const port = Number(process.env.PORT || 8080);
app.listen(port);
