import Google, { type GoogleProfile } from '@auth/core/providers/google';

export function verifiedProfile(info: GoogleProfile) {
  if (info.email_verified !== true) throw new Error('Google email is not verified');
  return { id: info.sub, name: info.name, email: info.email, image: info.picture, emailVerified: true };
}

export const GoogleSignIn = Google({ profile: verifiedProfile });
