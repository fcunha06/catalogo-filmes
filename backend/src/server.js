// shortcut: só para dev local, sem teste unitário; excluído da cobertura.
const { buildApp } = require('../../api/index.js');

const port = process.env.PORT || 3000;
buildApp().listen(port, () => console.log(`API em http://localhost:${port}`));
