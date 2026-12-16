/* Minimal standalone runtime for the outfit-lab template: {{holes}}, <sc-for>, <sc-if>, on* handlers.
   Renders with Preact so state updates diff the DOM instead of rebuilding it. */
(function () {
  var P = window.preact, h = P.h, Fragment = P.Fragment;
  var HOLE = /\{\{\s*([^}]*?)\s*\}\}/g;

  function parts(str) {
    var out = [], last = 0, m;
    HOLE.lastIndex = 0;
    while ((m = HOLE.exec(str))) {
      if (m.index > last) out.push(str.slice(last, m.index));
      out.push({ e: m[1] });
      last = m.index + m[0].length;
    }
    if (last < str.length) out.push(str.slice(last));
    return out;
  }

  function lookup(expr, scope) {
    if (expr === 'true') return true;
    if (expr === 'false') return false;
    if (expr === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(expr)) return +expr;
    var path = expr.split('.'), v;
    for (var i = scope.length - 1; i >= 0; i--) {
      if (scope[i] && Object.prototype.hasOwnProperty.call(scope[i], path[0])) { v = scope[i][path[0]]; break; }
    }
    for (var j = 1; j < path.length && v != null; j++) v = v[path[j]];
    return v;
  }

  function val(p, scope) {
    if (p.length === 1 && typeof p[0] === 'object') return lookup(p[0].e, scope); // raw value
    var s = '';
    for (var i = 0; i < p.length; i++) {
      if (typeof p[i] === 'string') s += p[i];
      else { var v = lookup(p[i].e, scope); s += v == null ? '' : v; }
    }
    return s;
  }

  function compile(node) {
    if (node.nodeType === 3) return { t: 'x', p: parts(node.nodeValue) };
    if (node.nodeType !== 1) return null;
    var tag = node.localName;
    var kids = [];
    var src = tag === 'template' ? node.content.childNodes : node.childNodes;
    for (var i = 0; i < src.length; i++) { var c = compile(src[i]); if (c) kids.push(c); }
    if (tag === 'sc-for') return { t: 'for', list: parts(node.getAttribute('list')), as: node.getAttribute('as'), k: kids };
    if (tag === 'sc-if') return { t: 'if', v: parts(node.getAttribute('value')), k: kids };
    var attrs = [];
    for (var a = 0; a < node.attributes.length; a++) {
      var at = node.attributes[a];
      attrs.push([at.name, parts(at.value)]);
    }
    return { t: 'el', tag: tag, a: attrs, k: kids };
  }

  function render(n, scope) {
    if (n.t === 'x') { var s = val(n.p, scope); return s === '' ? null : String(s); }
    if (n.t === 'if') return val(n.v, scope) ? kids(n.k, scope) : null;
    if (n.t === 'for') {
      var list = val(n.list, scope) || [];
      return list.map(function (item, i) {
        var o = {}; o[n.as] = item;
        return h(Fragment, { key: i }, kids(n.k, scope.concat([o])));
      });
    }
    var props = {};
    for (var i = 0; i < n.a.length; i++) {
      var name = n.a[i][0], v = val(n.a[i][1], scope);
      if (v === false || v == null) {
        if (name.indexOf('aria-') === 0) props[name] = String(v === false ? 'false' : '');
        continue;
      }
      if (name.slice(0, 2) === 'on') props[name] = typeof v === 'function' ? v : undefined;
      else props[name] = v === true ? (name.indexOf('aria-') === 0 ? 'true' : '') : v;
    }
    return h(n.tag, props, kids(n.k, scope));
  }

  function kids(list, scope) {
    var out = [];
    for (var i = 0; i < list.length; i++) out.push(render(list[i], scope));
    return out;
  }

  window.DCLogic = class DCLogic extends P.Component {
    render() { return h(Fragment, null, kids(window.__DC_TREE, [this.renderVals()])); }
  };

  window.__dcMount = function (Component) {
    var tpl = document.getElementById('dc-template');
    var root = compile(tpl);
    window.__DC_TREE = root.k;
    P.render(h(Component, {}), document.getElementById('app'));
  };
})();
