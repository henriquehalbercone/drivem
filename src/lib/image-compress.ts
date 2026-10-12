export interface CompressionOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  outputFormat?: "image/webp" | "image/jpeg";
}

export interface CompressionResult {
  file: File;
  originalSize: number;
  compressedSize: number;
  reductionPercentage: number;
  width: number;
  height: number;
}

/**
 * Comprime uma imagem no navegador antes do upload para economizar banda e armazenamento no Supabase Storage.
 * Reduz fotos pesadas de celulares (4MB-12MB) para ~100-200KB em WebP com resolução máxima de 1280px.
 */
export async function compressImage(
  file: File,
  options: CompressionOptions = {},
): Promise<CompressionResult> {
  const {
    maxWidth = 1280,
    maxHeight = 1280,
    quality = 0.8,
    outputFormat = "image/webp",
  } = options;

  // Se não for imagem, retorna o arquivo original
  if (!file.type.startsWith("image/")) {
    return {
      file,
      originalSize: file.size,
      compressedSize: file.size,
      reductionPercentage: 0,
      width: 0,
      height: 0,
    };
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Falha ao ler o arquivo da imagem"));
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject(new Error("Falha ao decodificar a imagem"));
      img.onload = () => {
        let { width, height } = img;

        // Redimensionamento proporcional mantendo a proporção de aspecto
        if (width > maxWidth || height > maxHeight) {
          if (width / height > maxWidth / maxHeight) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");

        if (!ctx) {
          return resolve({
            file,
            originalSize: file.size,
            compressedSize: file.size,
            reductionPercentage: 0,
            width: img.width,
            height: img.height,
          });
        }

        // Fundo branco caso converta para JPEG
        if (outputFormat === "image/jpeg") {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, width, height);
        }

        ctx.drawImage(img, 0, 0, width, height);

        // Gera o blob compactado
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              return resolve({
                file,
                originalSize: file.size,
                compressedSize: file.size,
                reductionPercentage: 0,
                width,
                height,
              });
            }

            const extension = outputFormat === "image/webp" ? ".webp" : ".jpg";
            const sanitizedBase = file.name.replace(/\.[^/.]+$/, "").replace(/[^a-zA-Z0-9_-]/g, "_");
            const newName = `${sanitizedBase}${extension}`;

            const compressedFile = new File([blob], newName, {
              type: outputFormat,
              lastModified: Date.now(),
            });

            const reductionPercentage = Math.max(
              0,
              Math.round(((file.size - compressedFile.size) / file.size) * 100),
            );

            resolve({
              file: compressedFile,
              originalSize: file.size,
              compressedSize: compressedFile.size,
              reductionPercentage,
              width,
              height,
            });
          },
          outputFormat,
          quality,
        );
      };

      img.src = e.target?.result as string;
    };

    reader.readAsDataURL(file);
  });
}
