// The WordPress host enqueues these globals before the application entry.
const reactExports = ['Children', 'cloneElement', 'Component', 'createContext', 'createElement', 'createRef', 'forwardRef', 'Fragment', 'isValidElement', 'lazy', 'memo', 'PureComponent', 'startTransition', 'StrictMode', 'Suspense', 'useCallback', 'useContext', 'useDebugValue', 'useDeferredValue', 'useEffect', 'useId', 'useImperativeHandle', 'useInsertionEffect', 'useLayoutEffect', 'useMemo', 'useReducer', 'useRef', 'useState', 'useSyncExternalStore', 'useTransition'];
const entries = {
  react: ['window.React', reactExports],
  'react-dom': ['window.ReactDOM', ['createPortal', 'flushSync']],
  'react-dom/client': ['window.wp.element', ['createRoot', 'hydrateRoot']],
  'react/jsx-runtime': ['window.ReactJSXRuntime', ['jsx', 'jsxs', 'Fragment']],
};

export function wordpressReact() {
  const prefix = '\0vw-wordpress:';
  return {
    name: 'vw-wordpress-react',
    enforce: 'pre',
    resolveId(source) {
      if (Object.hasOwn(entries, source)) return prefix + source;
    },
    generateBundle(_options, bundle) {
      for (const output of Object.values(bundle)) {
        if (output.type !== 'chunk') continue;
        for (const id of output.moduleIds) {
          if (/[/\\]node_modules[/\\](react|react-dom|scheduler)[/\\]/.test(id)) {
            this.error(`WordPress build unexpectedly bundled a React dependency: ${id}`);
          }
        }
      }
    },
    load(id) {
      if (!id.startsWith(prefix)) return;
      const [global, members] = entries[id.slice(prefix.length)];
      return [
        `const api = ${global};`,
        'export default api;',
        ...members.map(member => `export const ${member} = api.${member};`)
      ].join('\n');
    }
  };
}
