import { relationshipKey } from './graph-utils.js';

export function relationTitle(edge, i18n) {
  return (i18n.language === 'en' ? edge.labelEn : edge.label) || i18n.tr(relationshipKey(edge));
}
export function localText(value, key, i18n) {
  return i18n.language === 'en' ? value[key + 'En'] || value[key] : value[key];
}
function element(tag, value) {
  const part = document.createElement(tag);
  if (value) part.textContent = value;
  return part;
}
export function nodeLink(node, activate) {
  const link = element('a', node.label);
  link.href = node.href ? '../' + node.href.replace(/^\.\//, '') : '#nod/' + encodeURIComponent(node.id);
  if (!node.href) link.addEventListener('click', event => { event.preventDefault(); activate(node); });
  return link;
}
function appendList(container, title, values, format) {
  if (!values.length) return;
  const list = element('ul');
  for (const value of values) {
    const item = element('li');
    item.append(format(value));
    list.append(item);
  }
  container.append(element('h3', title), list);
}
function appendMetadata(parent, label, value) {
  if (!value) return;
  const line = element('p');
  line.append(element('strong', label), document.createTextNode(' ' + value));
  parent.append(line);
}

export function showRelationship(edge, index, i18n, activate) {
  document.body.dataset.graphSidebar = 'visible';
  const source = index.byId.get(edge.source);
  const target = index.byId.get(edge.target);
  const title = document.querySelector('#detail-title');
  const copy = document.querySelector('#detail-copy');
  const links = document.querySelector('#detail-links');
  title.textContent = relationTitle(edge, i18n);
  copy.textContent = localText(edge, 'explanation', i18n) || i18n.tr('Nu există o explicație validată pentru această relație.');
  links.replaceChildren();
  const endpoints = element('p');
  endpoints.append(nodeLink(source, activate), document.createTextNode(edge.directed ? ' → ' : ' ↔ '), nodeLink(target, activate));
  links.append(endpoints);
  appendMetadata(links, i18n.tr('Direcție'), i18n.tr(edge.directed ? 'Orientată' : 'Simetrică'));
  appendMetadata(links, i18n.tr('Validare'), i18n.tr(edge.validation === 'validated' ? 'Relație verificată' : 'Asociere din catalog'));
  appendList(links, i18n.tr('Lecții de referință'), (edge.references || []).map(id => index.byId.get(id)).filter(Boolean), node => nodeLink(node, activate));
}

export function appendNodeDetails(container, node, index, i18n, activate, selectEdge) {
  const extras = element('div');
  extras.className = 'graph-metadata';
  const chapters = (node.chapters || (node.chapter ? [node.chapter] : []))
    .map(id => index.byId.get('chapter:' + id)).filter(chapter => chapter && chapter.id !== node.id);
  appendList(extras, i18n.tr('Capitole asociate'), chapters, chapter => nodeLink(chapter, activate));
  appendMetadata(extras, i18n.tr('Definiție'), localText(node, 'definition', i18n));
  appendMetadata(extras, i18n.tr('Simbol'), node.symbol);
  appendMetadata(extras, i18n.tr('Unitate SI'), node.unit);
  appendMetadata(extras, i18n.tr('Clasificare'), node.classification && i18n.tr(node.classification));
  appendMetadata(extras, i18n.tr('Ecuație'), node.equation);
  appendMetadata(extras, i18n.tr('Variabile'), localText(node, 'variables', i18n));
  appendMetadata(extras, i18n.tr('Condiții de valabilitate'), localText(node, 'conditions', i18n));
  if (['quantity', 'law', 'concept'].includes(node.type) && !node.definition && !node.equation) {
    extras.append(element('p', i18n.tr('Fișa științifică detaliată nu este disponibilă pentru acest nod.')));
  }
  const adjacent = index.adjacency.get(node.id) || [];
  const incident = adjacent.map(item => item.edge || item).filter(edge => edge.source && edge.target);
  const educational = incident.filter(edge => relationshipKey(edge) === 'requires' && edge.validation === 'validated');
  if (node.type === 'lesson') {
    appendList(extras, i18n.tr('Lecții prealabile validate'), educational.filter(edge => edge.source === node.id), edge => nodeLink(index.byId.get(edge.target), activate));
    appendList(extras, i18n.tr('Lecții care continuă subiectul'), educational.filter(edge => edge.target === node.id), edge => nodeLink(index.byId.get(edge.source), activate));
    if (!educational.some(edge => edge.source === node.id)) extras.append(element('p', i18n.tr('Pentru această lecție nu există încă prerechizite validate.')));
  }
  if (incident.length) {
    const details = element('details');
    details.append(element('summary', i18n.tr('Relații ale nodului')));
    for (const edge of incident) {
      const other = index.byId.get(edge.source === node.id ? edge.target : edge.source);
      if (!other) continue;
      const button = element('button', relationTitle(edge, i18n) + ' · ' + other.label);
      button.type = 'button';
      button.className = 'control-button';
      button.addEventListener('click', () => selectEdge(edge));
      details.append(button);
    }
    extras.append(details);
  }
  container.append(extras);
}

export function openExploration(mode, graph, index, i18n, activate, selectEdge) {
  const dialog = document.querySelector('#graph-explore-dialog');
  const content = document.querySelector('#graph-explore-content');
  document.querySelector('#graph-explore-title').textContent = i18n.tr(mode === 'analogy' ? 'Analogii fizice' : 'Explorare între capitole');
  content.replaceChildren();
  const closeAndActivate = value => { dialog.close(); activate(value); };
  if (mode === 'analogy') {
    const analogies = graph.edges.filter(edge => relationshipKey(edge) === 'analogous_to' && edge.analogy);
    for (const edge of analogies) {
      const body = element('section');
      const analogy = edge.analogy;
      const source = index.byId.get(edge.source);
      const target = index.byId.get(edge.target);
      body.append(element('h3', source.label + ' ↔ ' + target.label), element('p', localText(edge, 'explanation', i18n)));
      for (const system of analogy.systems) appendMetadata(body, localText(system, 'label', i18n), system.equation);
      appendList(body, i18n.tr('Corespondențe'), analogy.correspondences, row => element('span', row.left + ' ↔ ' + row.right + ' · ' + localText(row, 'label', i18n)));
      appendMetadata(body, i18n.tr('Structură comună'), localText(analogy, 'structure', i18n));
      appendMetadata(body, i18n.tr('Diferențe fizice'), localText(analogy, 'differences', i18n));
      appendMetadata(body, i18n.tr('Limite'), localText(analogy, 'limits', i18n));
      appendList(body, i18n.tr('Lecții de referință'), (edge.references || []).map(id => index.byId.get(id)).filter(Boolean), node => nodeLink(node, closeAndActivate));
      const button = element('button', i18n.tr('Arată relația în graf'));
      button.type = 'button';
      button.className = 'control-button';
      button.addEventListener('click', () => { dialog.close(); selectEdge(edge); });
      body.append(button);
      content.append(body);
    }
  } else {
    content.append(element('p', i18n.tr('Nodurile de mai jos apar în lecții din cel puțin două capitole. Asocierea indică un subiect comun.')));
    for (const node of graph.nodes.filter(node => !['lesson','chapter'].includes(node.type) && (node.chapters || []).length > 1)) {
      const row = element('details');
      row.append(element('summary', node.label));
      const chapters = node.chapters.map(id => index.byId.get('chapter:' + id)).filter(Boolean);
      appendList(row, i18n.tr('Capitole asociate'), chapters, value => nodeLink(value, closeAndActivate));
      const linked = (index.adjacency.get(node.id) || []).map(item => item.edge || item)
        .map(edge => index.byId.get(edge.source === node.id ? edge.target : edge.source)).filter(value => value?.type === 'lesson');
      appendList(row, i18n.tr('Lecții de referință'), [...new Set(linked)], lesson => nodeLink(lesson, closeAndActivate));
      content.append(row);
    }
  }
  if (!content.childElementCount) content.append(element('p', i18n.tr('Datele validate nu sunt disponibile.')));
  if (!dialog.open) dialog.showModal();
}
