import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export const getSupabaseAdmin = () => {
  if (!supabaseUrl || !serviceRoleKey) {
    const error = new Error('Supabase env vars are missing.');
    error.statusCode = 500;
    throw error;
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });
};

const personalUser = {
  id: '00000000-0000-4000-8000-000000000001',
  email: 'personal@kal-kya-pehnun.local'
};

export const ensureUser = async ({ id, email }) => {
  const user = {
    id,
    email: email || personalUser.email
  };

  const { error } = await getSupabaseAdmin().from('users').upsert(user, { onConflict: 'id' });

  if (error) {
    throw error;
  }

  return user;
};

export const getUserContextFromRequest = async (request, explicitUserId, explicitEmail) => {
  if (explicitUserId) {
    return ensureUser({ id: explicitUserId, email: explicitEmail });
  }

  const authHeader = request.headers.get('authorization');

  if (!authHeader?.startsWith('Bearer ')) {
    return ensureUser(personalUser);
  }

  const token = authHeader.slice('Bearer '.length);
  const { data, error } = await getSupabaseAdmin().auth.getUser(token);

  if (error || !data.user) {
    const authError = new Error('Invalid Supabase session.');
    authError.statusCode = 401;
    throw authError;
  }

  return ensureUser({
    id: data.user.id,
    email: data.user.email
  });
};
