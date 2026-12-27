const LADO_MAXIMO = 1280;

/**
 * Reduz a foto antes do envio (rede fraca no campo). Redesenhar no canvas também remove o EXIF,
 * que costuma trazer o GPS exato. Lança erro se o navegador não souber abrir o arquivo.
 */
export async function prepararFoto(arquivo: Blob): Promise<Blob> {
  const imagem = await createImageBitmap(arquivo, { imageOrientation: 'from-image' });
  try {
    const escala = Math.min(1, LADO_MAXIMO / Math.max(imagem.width, imagem.height));
    const tela = document.createElement('canvas');
    tela.width = Math.round(imagem.width * escala);
    tela.height = Math.round(imagem.height * escala);
    const ctx = tela.getContext('2d');
    if (!ctx) throw new Error('canvas indisponível');
    ctx.drawImage(imagem, 0, 0, tela.width, tela.height);
    return await new Promise((ok, falha) =>
      tela.toBlob((b) => (b ? ok(b) : falha(new Error('falha ao converter a foto'))), 'image/jpeg', 0.9),
    );
  } finally {
    imagem.close();
  }
}
