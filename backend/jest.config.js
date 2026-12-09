module.exports = {
  testEnvironment: 'node',
  coverageReporters: ['lcov', 'text'],
  collectCoverageFrom: [
    'src/**/*.js',
    // shortcut: wrapper fino de I/O sobre o Supabase, sem teste unitário; coberto no smoke da Task 11. Testar com mock se ganhar lógica.
    '!src/auth/supabaseAuth.js',
    // shortcut: bootstrap de dev local; sem teste.
    '!src/server.js',
  ],
};
