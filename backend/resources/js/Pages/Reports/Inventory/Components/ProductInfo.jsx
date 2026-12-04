import React, { useState } from "react";
import { Package } from "lucide-react";

function getProductImageUrl(imagePath) {
    if (!imagePath) {
        return null;
    }

    const path = String(imagePath)
        .trim()
        .replace(/\\/g, "/");

    if (!path) {
        return null;
    }

    if (/^https?:\/\//i.test(path)) {
        return path;
    }

    const normalizedPath = path.replace(/^\/+/, "");

    if (
        normalizedPath.startsWith("storage/") ||
        normalizedPath.startsWith("images/")
    ) {
        return `/${normalizedPath}`;
    }

    return `/storage/${normalizedPath}`;
}

function ProductThumbnail({ imageUrl, name }) {
    const [imageError, setImageError] = useState(false);

    return (
        <div className="inventory-report-product-icon">
            {imageUrl && !imageError ? (
                <img
                    src={imageUrl}
                    alt={name}
                    className="inventory-report-product-image"
                    loading="lazy"
                    decoding="async"
                    onError={() => setImageError(true)}
                />
            ) : (
                <Package
                    size={19}
                    strokeWidth={1.7}
                    aria-hidden="true"
                />
            )}
        </div>
    );
}

export default function ProductInfo({
    product = {},
}) {
    const name =
        product.name ||
        product.product_name ||
        "Unavailable product";

    const sku =
        product.sku ||
        product.product_sku ||
        "No SKU";

    const imageUrl = getProductImageUrl(
        product.image_path ||
        product.product_image_path
    );

    return (
        <div className="inventory-report-product-info">
            <ProductThumbnail
                key={imageUrl || "no-image"}
                imageUrl={imageUrl}
                name={name}
            />

            <div className="inventory-report-product-details">
                <span className="inventory-report-product-name">
                    {name}
                </span>

                <span className="inventory-report-product-sku">
                    {sku}
                </span>
            </div>
        </div>
    );
}