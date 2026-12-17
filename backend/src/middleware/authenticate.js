
import { createClient } from "@supabase/supabase-js";

export async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Access token is required.",
        code: "UNAUTHORIZED",
      });
    }

    const token = authHeader.split(" ")[1];

    // Create a Supabase client using the user's access token.
    const userSupabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_ANON_KEY,
      {
        global: {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // Verify the access token with Supabase Auth.
    const { data, error } = await userSupabase.auth.getUser(token);

    if (error || !data.user) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired access token.",
        code: "INVALID_TOKEN",
      });
    }

    // Store authenticated user and user-scoped Supabase client.
    req.user = data.user;
    req.supabase = userSupabase;

    next();
  } catch (error) {
    next(error);
  }
}
