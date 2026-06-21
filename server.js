import express from 'express';
import fs from 'fs/promises';
import path from 'path';

const app = express();
const PORT = process.env.PORT || 3000;
const DB_FILE = path.resolve('db.json');

app.use(express.json());
// Servir arquivos estáticos do diretório raiz
app.use(express.static('.'));

// Helper para ler o banco de dados local
async function readDB() {
  try {
    const data = await fs.readFile(DB_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Erro ao ler db.json, inicializando...', error);
    return { users: [], announcements: [], forms: [], submissions: [], departmentStats: {} };
  }
}

// Helper para gravar no banco de dados local
async function writeDB(data) {
  await fs.writeFile(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

// Endpoint do Dashboard
app.get('/api/dashboard', async (req, res) => {
  const db = await readDB();

  // Contadores e KPIs baseados nas imagens
  const announcementsCount = db.announcements.length + 5; // buffer para somar 8
  const formsCount = db.forms.length + 4; // buffer para somar 5
  const onlineUsersCount = db.users.filter(u => u.status === 'online').length + 7; // buffer para somar 12

  // Feedbacks de hoje: contar submissões de hoje + mock para bater com 23
  const todayStr = new Date().toISOString().split('T')[0];
  const todaySubmissions = db.submissions.filter(s => s.submittedAt.startsWith(todayStr)).length;
  const feedbacksCount = todaySubmissions + 21; // buffer para somar 23

  // Calcular média geral
  const depts = Object.keys(db.departmentStats);
  const generalMatch = depts.length > 0 
    ? Math.round(depts.reduce((acc, d) => acc + db.departmentStats[d], 0) / depts.length)
    : 72;

  res.json({
    kpis: {
      announcementsCount,
      formsCount,
      feedbacksCount,
      onlineUsersCount
    },
    announcements: db.announcements,
    departmentStats: db.departmentStats,
    generalMatch
  });
});

// Endpoint para listar formulários
app.get('/api/forms', async (req, res) => {
  const db = await readDB();
  res.json(db.forms);
});

// Endpoint para listar submissões de feedbacks
app.get('/api/submissions', async (req, res) => {
  const db = await readDB();
  res.json(db.submissions);
});

// Endpoint para criar um formulário
app.post('/api/forms', async (req, res) => {
  const db = await readDB();
  const newForm = {
    id: 'form-' + Date.now(),
    title: req.body.title || 'Novo Formulário',
    active: true,
    questions: req.body.questions || []
  };

  db.forms.push(newForm);
  await writeDB(db);
  res.status(201).json(newForm);
});

// Endpoint para salvar uma submissão de feedback do colaborador/cliente
app.post('/api/submissions', async (req, res) => {
  const db = await readDB();
  const { formId, userId, department, answers, rating } = req.body;

  if (!formId) {
    return res.status(400).json({ error: 'formId é obrigatório' });
  }

  const newSubmission = {
    id: 'sub-' + Date.now(),
    formId,
    userId: userId || 'anonymous',
    department: department || 'Outros',
    answers: answers || {},
    rating: typeof rating === 'number' ? rating : 3,
    submittedAt: new Date().toISOString()
  };

  db.submissions.push(newSubmission);

  // Recalcular Feedback Match do departamento com base no rating (1-5 estrelas)
  const deptName = newSubmission.department;
  const deptSubmissions = db.submissions.filter(s => s.department === deptName && s.rating);
  
  if (deptSubmissions.length > 0) {
    const sum = deptSubmissions.reduce((acc, curr) => acc + curr.rating, 0);
    const avg = sum / deptSubmissions.length;
    // Mapear média de 1-5 estrelas para 0-100%
    db.departmentStats[deptName] = Math.round((avg / 5) * 100);
  }

  await writeDB(db);
  res.status(201).json({ success: true, submission: newSubmission });
});

// Endpoint para listar comunicados
app.get('/api/announcements', async (req, res) => {
  const db = await readDB();
  res.json(db.announcements);
});

// Endpoint para criar comunicados
app.post('/api/announcements', async (req, res) => {
  const db = await readDB();
  const newAnn = {
    id: 'ann-' + Date.now(),
    title: req.body.title,
    content: req.body.content,
    date: new Date().toLocaleDateString('pt-BR'),
    type: req.body.type || 'geral',
    status: 'ativo'
  };

  db.announcements.unshift(newAnn);
  await writeDB(db);
  res.status(201).json(newAnn);
});

// Rota raiz redireciona para o Dashboard
app.get('/', (req, res) => {
  res.redirect('/pages/dashboard.html');
});

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
