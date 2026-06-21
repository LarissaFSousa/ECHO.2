const catalogCheckboxes = document.querySelectorAll('.catalog input[type="checkbox"]');
const selectedContainer = document.getElementById('selected-questions');
const addCustomInput = document.getElementById('custom-question');
const customTypeSelect = document.getElementById('custom-type');
const addCustomBtn = document.getElementById('add-custom-btn');
const saveBtn = document.getElementById('save-btn');
const previewBtn = document.getElementById('preview-btn');

let formQuestions = [];

function updateSelected(){
  selectedContainer.innerHTML='';
  formQuestions=[];
  catalogCheckboxes.forEach(cb=>{
    if(cb.checked){
      formQuestions.push({text:cb.value,type:cb.dataset.type});
      const div=document.createElement('div');
      div.className='form-question';
      div.textContent=cb.value+' ('+cb.dataset.type+')';
      selectedContainer.appendChild(div);
    }
  });
}

catalogCheckboxes.forEach(cb=>cb.addEventListener('change',updateSelected));

addCustomBtn.addEventListener('click',()=>{
  const text=addCustomInput.value.trim();
  if(text==='') return;
  const type=customTypeSelect.value;
  formQuestions.push({text,type});
  const div=document.createElement('div');
  div.className='form-question';
  div.textContent=text+' ('+type+')';
  selectedContainer.appendChild(div);
  addCustomInput.value='';
});

saveBtn.addEventListener('click', async ()=>{
  if(formQuestions.length === 0) {
    alert('Selecione ou crie pelo menos uma pergunta para o formulário!');
    return;
  }
  
  try {
    const response = await fetch('/api/forms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Formulário para Cliente',
        questions: formQuestions
      })
    });
    if(response.ok) {
      alert('Formulário salvo no servidor com sucesso!');
    } else {
      alert('Erro ao salvar formulário no servidor.');
    }
  } catch(error) {
    console.error('Erro de rede ao salvar formulário:', error);
    // Fallback para localStorage
    localStorage.setItem('echoForm', JSON.stringify(formQuestions));
    alert('Servidor indisponível. Formulário salvo localmente (localStorage)!');
  }
});

const previewModal=document.getElementById('preview-modal');
const previewClose=document.getElementById('preview-close');
const previewQuestions=document.getElementById('preview-questions');

function createAnswerField(q){
  if(q.type==='text'){
    return `<input type="text" placeholder="Responder aqui...">`;
  } else if(q.type==='yesno'){
    return `<div class="radio-group">
              <label><input type="radio" name="${q.text}"> Sim</label>
              <label><input type="radio" name="${q.text}"> Não</label>
            </div>`;
  } else if(q.type==='multiple'){
    return `<div class="checkbox-group">
              <label><input type="checkbox"> Opção 1</label>
              <label><input type="checkbox"> Opção 2</label>
            </div>`;
  } else if(q.type==='rating'){
    return `<div class="stars">
              <span data-val="1">★</span><span data-val="2">★</span><span data-val="3">★</span><span data-val="4">★</span><span data-val="5">★</span>
            </div>`;
  }
}

previewBtn.addEventListener('click',()=>{
  previewQuestions.innerHTML='';
  formQuestions.forEach(q=>{
    const div=document.createElement('div');
    div.className='preview-question';
    div.innerHTML=`<h3>${q.text}</h3>`+createAnswerField(q);
    previewQuestions.appendChild(div);
  });

  document.querySelectorAll('.stars').forEach(starDiv=>{
    const stars=starDiv.querySelectorAll('span');
    stars.forEach((star,i)=>{
      star.addEventListener('click',()=>{
        stars.forEach((s,j)=>s.classList.toggle('selected',j<=i));
      });
    });
  });

  previewModal.style.display='flex';
});

// Envio das respostas para o servidor
const submitBtn = previewModal.querySelector('.submit-btn');
if (submitBtn) {
  submitBtn.addEventListener('click', async () => {
    const answers = {};
    let rating = 3;

    const previewItems = previewModal.querySelectorAll('.preview-question');
    if (previewItems.length === 0) {
      alert('Nenhuma pergunta para responder.');
      return;
    }

    previewItems.forEach((item) => {
      const qText = item.querySelector('h3').textContent;
      const originalQuestion = formQuestions.find(q => q.text === qText);
      const qType = originalQuestion ? originalQuestion.type : 'text';

      if (qType === 'text') {
        const input = item.querySelector('input[type="text"]');
        answers[qText] = input ? input.value : '';
      } else if (qType === 'yesno') {
        const checkedRadio = item.querySelector('input[type="radio"]:checked');
        answers[qText] = checkedRadio ? checkedRadio.parentNode.textContent.trim() : '';
      } else if (qType === 'multiple') {
        const checkedBoxes = Array.from(item.querySelectorAll('input[type="checkbox"]:checked')).map(cb => cb.parentNode.textContent.trim());
        answers[qText] = checkedBoxes;
      } else if (qType === 'rating') {
        const selectedStars = item.querySelectorAll('.stars span.selected').length;
        answers[qText] = selectedStars;
        if (selectedStars > 0) rating = selectedStars;
      }
    });

    // Simular departamento do colaborador que respondeu
    const departments = ["Recursos Humanos", "Tecnologia da Informação", "Financeiro", "Marketing", "Operações"];
    const randomDept = departments[Math.floor(Math.random() * departments.length)];

    const payload = {
      formId: 'form-1',
      userId: 'user-' + Math.floor(Math.random() * 100),
      department: randomDept,
      answers: answers,
      rating: rating
    };

    try {
      const response = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        alert(`Respostas enviadas com sucesso! Simulado como colaborador de: ${randomDept}`);
        previewModal.style.display = 'none';
      } else {
        alert('Erro ao enviar as respostas para o servidor.');
      }
    } catch(err) {
      console.error('Erro ao enviar submissão:', err);
      alert('Servidor offline. Não foi possível enviar as respostas.');
    }
  });
}

previewClose.addEventListener('click',()=>{previewModal.style.display='none';});
window.addEventListener('click',e=>{if(e.target===previewModal){previewModal.style.display='none';}});