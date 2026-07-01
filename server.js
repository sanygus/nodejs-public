const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

// Любой HTTP-метод на "/" отвечает текущим временем в UTC
app.all('/', (req, res) => {
  res.json({ currentTime: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
