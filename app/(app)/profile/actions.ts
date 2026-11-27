"use server";

import { mutate } from "@/lib/services/mutation";
import { saveProfile, uploadProfilePhoto } from "@/lib/services/profile";
import { profileSchema } from "@/lib/validation/schemas";

export async function saveProfileAction(form: FormData) {
  return mutate(async (userId) => { await saveProfile(userId, profileSchema.parse(Object.fromEntries(form))); return null; });
}

export async function uploadProfilePhotoAction(form: FormData) {
  return mutate((userId) => uploadProfilePhoto(userId, form.get("photo")));
}
