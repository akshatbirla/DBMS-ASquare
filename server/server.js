require('dotenv').config();
const app = require('./src/app');
const { BRAND_NAME } = require('./src/config/brand');
const { checkConnection } = require('./src/config/pool');

const PORT = Number(process.env.PORT) || 5001;

app.listen(PORT, async () => {
  console.log(`[${BRAND_NAME} API] Listening on http://localhost:${PORT}`);
  await checkConnection();
});
