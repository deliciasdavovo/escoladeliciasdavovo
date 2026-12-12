(() => {
  const empty = () => ({ aulas: {}, estudos: {} });
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  function url(value) {
    try {
      if (!value) return '';
      const parsed = new URL(value, location.href);
      return ['https:', 'http:'].includes(parsed.protocol) ? parsed.href : '';
    } catch { return ''; }
  }
  function materials(data) {
    if (!data) return '';
    const video = url(data.video);
    const pdf = url(data.pdf);
    return (video || pdf ? '<aside class="editorial-material" aria-label="Materiais da aula">' : '') +
      (video ? (/\.(mp4|webm)$/i.test(new URL(video).pathname)
        ? '<video controls playsinline preload="metadata" style="width:100%;max-height:65vh" src="' + esc(video) + '"></video>'
        : '<p><a target="_blank" rel="noopener" href="' + esc(video) + '">Assistir ao vídeo ↗</a></p>') : '') +
      (pdf ? '<p><a target="_blank" rel="noopener" href="' + esc(pdf) + '">Abrir material em PDF ↗</a></p>' : '') +
      (video || pdf ? '</aside>' : '');
  }
  const preview = window !== parent && new URLSearchParams(location.search).has('previa');
  async function read() {
    if (preview && parent.escolaPrevia) {
      return parent.escolaPrevia;
    }
    try {
      const response = await fetch('escola-publicado.json', {cache:'no-cache'});
      if (response.ok) return await response.json();
    } catch {}
    return empty();
  }
  window.escolaEditorial = { esc, url, materials, preview, read: read() };
})();
