const baseEditorialReady = escolaEditorial.read.then(data => {
  const {esc, materials} = escolaEditorial;
  const registry = [];
  for (const course of courses) {
    if (course.id.startsWith('is-')) continue;
    course.lessons.forEach((lesson, index) => {
      const key = course.id + '-' + index;
      registry.push({key, group:course.name, title:lesson.title, text:lesson.text,
        task:lesson.task || '', items:lesson.items || [], quiz:lesson.quiz || []});
      const edit = data.aulas[key];
      if (!edit) return;
      lesson.editorial = edit;
      if (edit.text) lesson.text = esc(edit.text).replace(/\n/g, '<br>');
      if (edit.task) lesson.task = edit.task;
      if (edit.quiz?.length === 5) lesson.quiz = edit.quiz.map(esc);
    });
  }
  if (escolaEditorial.preview) save = () => {};
  const original = renderModal;
  renderModal = function () {
    original();
    const lesson = currentCourse?.lessons[currentLesson];
    const edit = lesson?.editorial;
    if (!edit) return;
    if (edit.documentHtml || edit.slides?.length || edit.simulations?.length) {
      const key=trainingKey();
      const content=document.querySelector('#modalBody .lesson-content');
      if(content) content.innerHTML='<div class="learning-stage"><h3>'+esc(lesson.title)+'</h3><p>Conteúdo do treinamento, slides complementares, simulações e vídeo quando disponível.</p><a class="action" style="display:inline-flex;text-decoration:none" href="treinamento.html?lesson='+encodeURIComponent(key)+'">Abrir treinamento</a></div>';
      const stats=document.querySelector('#modalHead .modal-head-stats');
      if(stats)stats.innerHTML='<span>Conteúdo e slides</span><span>Simulações</span>';
      return;
    }
    if (currentStage === 1 && edit.task && !document.querySelector('#modalBody .escola-atividade')) {
      document.querySelector('#modalBody .task-list')?.insertAdjacentHTML('beforebegin',
        '<p style="white-space:pre-line">' + esc(edit.task) + '</p>');
    }
    if (currentStage === 0) {
      const stage = document.querySelector('#modalBody .learning-stage');
      const intro = stage?.querySelector('.pdf-intro p,.sd-reader-intro p');
      if (edit.text && intro) intro.innerHTML = lesson.text;
      if (escolaEditorial.url(edit.pdf)) {
        stage?.querySelectorAll('.pdf-download,.pdf-reader,.pdf-read-bar,.pdf-page-frame,.pdf-pager,.pdf-completion,.pdf-help,.sd-reader-progress,#sdReaderPage,.sd-reader-nav,.sd-reader-finish,.sd-reader-foot').forEach(el => {el.hidden = true});
      }
      stage?.querySelector('h3')?.insertAdjacentHTML('afterend', materials(edit));
      if (stage?.querySelector('.pdf-intro,.sd-reader-intro') && escolaEditorial.url(edit.pdf)) {
        const button = document.createElement('button');
        button.className = 'action';
        button.textContent = 'Ir para Praticar →';
        button.onclick = () => moveStage(1);
        stage.append(button);
      }
    }
  };
  return registry;
});
