import supabase from '../client';

// Uploads one profile picture and returns its storage path.
// The caller saves that path in profiles.profile_picture.
export async function uploadProfilePicture(
  userId: string,
  uri: string,
  mimeType: string,
): Promise<string> {
  const ext = mimeType.split('/')[1] ?? 'jpg';
  const path = `profile-pictures/${userId}/${Date.now()}.${ext}`;
  const body = await (await fetch(uri)).arrayBuffer();

  const { error } = await supabase.storage
    .from('photos')
    .upload(path, body, { contentType: mimeType });
  if (error) throw error;
  return path;
}

export async function getProfilePictureUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from('photos')
    .createSignedUrl(path, 3600);
  if (error) throw error;
  return data.signedUrl;
}
