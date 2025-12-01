/**
 * Custom ESLint rules for enforcing server-first architecture
 */

export const serverFirstRules = {
  meta: {
    name: 'server-first',
    version: '1.0.0',
  },
  rules: {
    'warn-client-imports-in-server': {
      meta: {
        type: 'suggestion',
        docs: {
          description: 'Warn when importing components with useState, useEffect, etc. into files without "use client"',
          category: 'Best Practices',
        },
        messages: {
          clientImport: 'This file imports "{{hook}}" but is not marked as a client component. Consider adding "use client" or refactoring.',
        },
      },
      create(context) {
        const _filename = context.getFilename()
        const sourceCode = context.getSourceCode()
        const hasUseClient = sourceCode.text.startsWith("'use client'") || sourceCode.text.startsWith('"use client"')

        return {
          ImportDeclaration(node) {
            if (!hasUseClient && node.source.value === 'react') {
              const clientHooks = ['useState', 'useEffect', 'useContext', 'useReducer', 'useCallback', 'useMemo', 'useRef', 'useLayoutEffect']

              node.specifiers.forEach(specifier => {
                if (specifier.type === 'ImportSpecifier' && clientHooks.includes(specifier.imported.name)) {
                  context.report({
                    node: specifier,
                    messageId: 'clientImport',
                    data: { hook: specifier.imported.name },
                  })
                }
              })
            }
          },
        }
      },
    },

    'prefer-link-over-router-push': {
      meta: {
        type: 'suggestion',
        docs: {
          description: 'Suggest using Link component instead of router.push for navigation',
          category: 'Performance',
        },
        messages: {
          preferLink: 'Consider using <Link> component instead of router.push() for better performance',
        },
        fixable: 'code',
      },
      create(context) {
        return {
          CallExpression(node) {
            if (
              node.callee.type === 'MemberExpression' &&
              node.callee.object.name === 'router' &&
              node.callee.property.name === 'push'
            ) {
              context.report({
                node,
                messageId: 'preferLink',
              })
            }
          },
        }
      },
    },

    'avoid-client-data-fetching': {
      meta: {
        type: 'suggestion',
        docs: {
          description: 'Warn against data fetching in useEffect',
          category: 'Best Practices',
        },
        messages: {
          clientFetch: 'Consider fetching data in a server component instead of useEffect',
        },
      },
      create(context) {
        return {
          CallExpression(node) {
            if (
              node.callee.name === 'useEffect' &&
              node.arguments[0] &&
              node.arguments[0].type === 'ArrowFunctionExpression'
            ) {
              const bodyText = context.getSourceCode().getText(node.arguments[0].body)
              const fetchPatterns = ['fetch(', 'axios', 'supabase', '.get(', '.post(', 'query(']

              if (fetchPatterns.some(pattern => bodyText.includes(pattern))) {
                context.report({
                  node,
                  messageId: 'clientFetch',
                })
              }
            }
          },
        }
      },
    },

    'no-unnecessary-use-client': {
      meta: {
        type: 'suggestion',
        docs: {
          description: 'Warn when "use client" is used but no client features are detected',
          category: 'Performance',
        },
        messages: {
          unnecessaryClient: 'This component is marked as client but does not use client-only features. Consider removing "use client".',
        },
      },
      create(context) {
        const sourceCode = context.getSourceCode()
        const hasUseClient = sourceCode.text.startsWith("'use client'") || sourceCode.text.startsWith('"use client"')

        if (!hasUseClient) return {}

        let usesClientFeatures = false
        const clientPatterns = [
          'useState', 'useEffect', 'useContext', 'useReducer',
          'useCallback', 'useMemo', 'useRef', 'useLayoutEffect',
          'onClick', 'onChange', 'onSubmit', 'onFocus', 'onBlur',
          'useRouter', 'usePathname', 'useSearchParams',
          'window.', 'document.', 'localStorage', 'sessionStorage'
        ]

        return {
          Program(_node) {
            const text = sourceCode.getText()
            usesClientFeatures = clientPatterns.some(pattern => text.includes(pattern))
          },
          'Program:exit'(node) {
            if (!usesClientFeatures && hasUseClient) {
              const firstLine = sourceCode.lines[0]
              if (firstLine.includes('use client')) {
                context.report({
                  node,
                  messageId: 'unnecessaryClient',
                  loc: { line: 1, column: 0 },
                })
              }
            }
          },
        }
      },
    },
  },
}

export const serverFirstConfig = {
  plugins: {
    'server-first': serverFirstRules,
  },
  rules: {
    'server-first/warn-client-imports-in-server': 'warn',
    'server-first/prefer-link-over-router-push': 'warn',
    'server-first/avoid-client-data-fetching': 'warn',
    'server-first/no-unnecessary-use-client': 'warn',
  },
}