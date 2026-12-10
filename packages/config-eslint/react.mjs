import reactHooks from 'eslint-plugin-react-hooks';
import jsxA11y from 'eslint-plugin-jsx-a11y';

export function createReactHooksConfig(files, { enforceSetStateInEffect = false } = {}) {
  return {
    files,
    plugins: {
      'react-hooks': reactHooks,
    },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
      ...(enforceSetStateInEffect ? { 'react-hooks/set-state-in-effect': 'error' } : {}),
    },
  };
}

export function createJsxA11yConfig(files) {
  return {
    ...jsxA11y.flatConfigs.recommended,
    files,
  };
}
