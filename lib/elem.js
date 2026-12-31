export function child(el, path) {
  if (!el) {
    return;
  }
  if (Array.isArray(el)) {
    el = el[0];
  }
  if (!Array.isArray(path)) {
    path = path.split('/');
  }
  const name = path.shift();
  if (!el.children) {
    return;
  }
  el = el.children[name];
  if (path.length) {
    return child(el, path);
  }
  return el;
}

export function value(el, path) {
  el = child(el, path);
  return el?.value;
}

export function attr(el, path, name) {
  el = child(el, path);
  return el?.attribs?.[name];
}

export function addChild(parent, name) {
  const child = {
    parent
  };
  parent.children = parent.children || {};
  if (!parent.children[name]) {
    parent.children[name] = child;
  } else {
    if (!Array.isArray(parent.children[name])) {
      parent.children[name] = [parent.children[name]];
    }
    parent.children[name].push(child);
  }
  return child;
}

export function addText(node, text) {
  node.value = text;
  return node;
}

export function concatText(node, text) {
  node.value = (node.value || '') + text;
  return node;
}
