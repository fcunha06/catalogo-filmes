const { createClient } = require('@supabase/supabase-js');

function makeVerifyToken({ url, anonKey }) {
  const client = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return async (token) => {
    try {
      const { data, error } = await client.auth.getUser(token);
      if (error || !data || !data.user) return null;
      return { id: data.user.id };
    } catch {
      return null; // nunca logar o token
    }
  };
}

module.exports = { makeVerifyToken };
