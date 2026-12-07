import { useState } from 'react'
import ImagenSuave from '../ui-tienda/ImagenSuave'

type ProductImage = {
  src: string
  alt: string
}

type ProductGalleryProps = {
  images: ProductImage[]
}

export default function ProductGallery({ images }: ProductGalleryProps) {
  const [activeImageIndex, setActiveImageIndex] = useState(0)
  const activeImage = images[activeImageIndex]

  return (
    <div className="space-y-4">
      <div className="group overflow-hidden rounded-3xl border border-stone-200 bg-cream-soft shadow-sm">
        <ImagenSuave
          key={activeImage.src}
          src={activeImage.src}
          alt={activeImage.alt}
          width={900}
          height={900}
          fetchPriority="high"
          decoding="async"
          className="aspect-square w-full object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
      </div>

      {images.length > 1 && (
        <ul className="grid grid-cols-4 gap-3 sm:grid-cols-5">
          {images.map((image, index) => {
            const activa = index === activeImageIndex
            return (
              <li key={`${image.src}-${index}`}>
                <button
                  type="button"
                  onClick={() => setActiveImageIndex(index)}
                  aria-label={`Ver ${image.alt}`}
                  aria-current={activa}
                  className={`block w-full overflow-hidden rounded-xl border-2 bg-white transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-brand/60 focus-visible:ring-offset-2 ${
                    activa ? 'border-rose-brand-dark shadow-md' : 'border-stone-200 opacity-80 hover:border-rose-brand hover:opacity-100'
                  }`}
                >
                  <ImagenSuave
                    src={image.src}
                    alt=""
                    width={200}
                    height={200}
                    loading="lazy"
                    decoding="async"
                    className="aspect-square w-full object-cover"
                  />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
