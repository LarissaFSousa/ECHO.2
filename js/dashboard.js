document.addEventListener('DOMContentLoaded', async () => {
  // Elementos do DOM
  const kpiAnnouncements = document.getElementById('kpi-announcements');
  const kpiForms = document.getElementById('kpi-forms');
  const kpiFeedbacks = document.getElementById('kpi-feedbacks');
  const kpiUsers = document.getElementById('kpi-users');
  const announcementsList = document.getElementById('announcements-list');
  const departmentList = document.getElementById('department-list');
  const donutSegment = document.getElementById('donut-segment');
  const donutPercentage = document.getElementById('donut-percentage');

  // Chamar API para obter dados
  try {
    const response = await fetch('/api/dashboard');
    if (!response.ok) throw new Error('Falha ao buscar dados do dashboard');
    const data = await response.json();

    // Renderizar KPIs
    kpiAnnouncements.textContent = data.kpis.announcementsCount;
    kpiForms.textContent = data.kpis.formsCount;
    kpiFeedbacks.textContent = data.kpis.feedbacksCount;
    kpiUsers.textContent = data.kpis.onlineUsersCount;

    // Renderizar Comunicados Recentes
    renderAnnouncements(data.announcements);

    // Renderizar Feedback Match - Departamentos
    renderDepartments(data.departmentStats);

    // Renderizar e Animar Donut Chart (Match Geral)
    animateDonut(data.generalMatch);

  } catch (error) {
    console.error('Erro ao carregar o dashboard:', error);
    // Fallback amigável caso o backend não esteja ativo
    loadFallbackData();
  }

  function renderAnnouncements(announcements) {
    announcementsList.innerHTML = '';
    if (!announcements || announcements.length === 0) {
      announcementsList.innerHTML = '<p class="loading-spinner">Nenhum comunicado recente.</p>';
      return;
    }

    // Exibir no máximo 3 comunicados
    announcements.slice(0, 3).forEach(ann => {
      const item = document.createElement('div');
      item.className = 'announcement-item';
      item.innerHTML = `
        <div class="announcement-left">
          <span class="status-dot"></span>
          <div class="announcement-content">
            <h3>${ann.title}</h3>
            <p>${ann.content}</p>
          </div>
        </div>
        <span class="announcement-date">${ann.date}</span>
      `;
      announcementsList.appendChild(item);
    });
  }

  function renderDepartments(stats) {
    departmentList.innerHTML = '';
    if (!stats || Object.keys(stats).length === 0) {
      departmentList.innerHTML = '<p class="loading-spinner">Nenhum dado por departamento.</p>';
      return;
    }

    // Ordenar departamentos pela pontuação de match de forma decrescente
    const sortedDepts = Object.entries(stats).sort((a, b) => b[1] - a[1]);

    sortedDepts.forEach(([name, val]) => {
      const item = document.createElement('div');
      item.className = 'department-item';
      item.innerHTML = `
        <span class="dept-name">${name}</span>
        <div class="dept-bar-container">
          <div class="dept-bar" style="width: 0%"></div>
        </div>
        <span class="dept-percentage">${val}%</span>
      `;
      departmentList.appendChild(item);

      // Gatilho para animação de preenchimento
      setTimeout(() => {
        item.querySelector('.dept-bar').style.width = `${val}%`;
      }, 100);
    });
  }

  function animateDonut(percentage) {
    const r = 40;
    const circumference = 2 * Math.PI * r; // ~251.2
    
    // Atualizar texto
    donutPercentage.textContent = `${percentage}%`;

    // Atualizar dashoffset com animação
    setTimeout(() => {
      const offset = circumference - (percentage / 100) * circumference;
      donutSegment.style.strokeDashoffset = offset;
    }, 200);
  }

  function loadFallbackData() {
    // Dados de contingência se rodado diretamente como estático (sem server.js)
    kpiAnnouncements.textContent = '8';
    kpiForms.textContent = '5';
    kpiFeedbacks.textContent = '23';
    kpiUsers.textContent = '12';

    renderAnnouncements([
      { title: "Manutenção Programada", content: "Sistema ficará indisponível das 22h às 2h.", date: "22/05/2025" },
      { title: "Nova Pesquisa de Clima", content: "Participe da pesquisa até 30/05.", date: "21/05/2025" },
      { title: "Treinamento - ECHO", content: "Treinamento obrigatório dia 28/05.", date: "20/05/2025" }
    ]);

    renderDepartments({
      "Recursos Humanos": 85,
      "Tecnologia da Informação": 78,
      "Financeiro": 65,
      "Marketing": 58,
      "Operações": 45
    });

    animateDonut(72);
  }
});
