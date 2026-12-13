/** Decode before accepting the file; an extension or declared MIME alone is insufficient. */
export async function readRasterImage(file:File):Promise<string> {
  if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('请选择有效的 JPG、PNG 或 WebP 图片');
  const url=await new Promise<string>((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>typeof reader.result==='string'?resolve(reader.result):reject(Error('图片读取失败'));
    reader.onerror=()=>reject(Error('图片读取失败'));
    reader.readAsDataURL(file);
  });
  await new Promise<void>((resolve,reject)=>{
    const image=new Image();
    image.onload=()=>image.naturalWidth&&image.naturalHeight?resolve():reject(Error('图片内容无效'));
    image.onerror=()=>reject(Error('图片内容无效，请重新选择'));
    image.src=url;
  });
  return url;
}
