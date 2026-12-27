export const uploadToCloudinary = async (pics) => {
  const cloud_name = "htmyejaf";
  const upload_preset = "zivioImage";

  if (!pics) throw new Error("No file provided to uploadToCloudinary");

  const data = new FormData();
  data.append("file", pics);
  data.append("upload_preset", upload_preset);
  data.append("cloud_name", cloud_name);

  // "auto" accepts both photos and videos
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud_name}/auto/upload`, {
    method: "POST",
    body: data,
  });
  const fileData = await res.json();

  if (!res.ok)
    throw new Error(fileData?.error?.message || `Cloudinary upload failed with status ${res.status}`);
  if (!fileData.secure_url && !fileData.url)
    throw new Error("Cloudinary response did not include a URL");

  return fileData.secure_url ?? fileData.url;
};
