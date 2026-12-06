exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ error: 'So aceito POST' }) };
  }
  try {
    const { image, mask, prompt } = JSON.parse(event.body || '{}');
    if (!image || !mask) {
      return { statusCode: 400, headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ error: 'Faltou imagem ou mascara' }) };
    }
    const imageBase64 = image.split(',')[1];
    const maskBase64 = mask.split(',')[1];
    const imageBuffer = Buffer.from(imageBase64, 'base64');
    const maskBuffer = Buffer.from(maskBase64, 'base64');
    const formData = new FormData();
    formData.append('image', new Blob([imageBuffer], { type: 'image/png' }), 'imagem.png');
    formData.append('mask', new Blob([maskBuffer], { type: 'image/png' }), 'mascara.png');
    formData.append('prompt', prompt || 'Completely remove the marked object, fill the area with natural beach sand, palm trees and sky, seamless, photorealistic, no trace of the object, no blur');
    const respostaHF = await fetch(
      'https://router.huggingface.co/hf-inference/models/runwayml/stable-diffusion-inpainting',
      { method: 'POST', headers: { Authorization: `Bearer ${process.env.HF_TOKEN}` }, body: formData }
    );
    if (!respostaHF.ok) {
      return { statusCode: 500, headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ error: 'IA gratis ocupada, tenta de novo em 20 segundos' }) };
    }
    const bytesImagem = await respostaHF.arrayBuffer();
    const base64Final = Buffer.from(bytesImagem).toString('base64');
    return { statusCode: 200, headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' }, body: JSON.stringify({ imageDataUrl: `data:image/png;base64,${base64Final}` }) };
  } catch (erro) {
    return { statusCode: 500, headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ error: 'Erro no servidor' }) };
  }
};
