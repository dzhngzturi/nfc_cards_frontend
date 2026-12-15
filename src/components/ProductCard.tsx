import { resolveAssetUrl } from "@/utils/assetUrl";
import React from "react";
import { Link } from "react-router-dom";

type Props = {
  image: string;
  title: string;
  description: string;
  url: string;
};

const ProductCard: React.FC<Props> = ({ image, title, description, url }) => {
  return (
    <Link
      to={url}
      className="block bg-white rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 text-slate-800 no-underline"
    >
      {/* IMAGE */}
      <div className="w-full h-48 overflow-hidden rounded-t-2xl bg-white">
        <img
          src={resolveAssetUrl(image)}
          alt={title}
          className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
        />
      </div>

      {/* BODY */}
      <div className="p-4 text-center">
        <h5 className="text-lg font-semibold">{title}</h5>
        <p className="text-sm text-slate-600 mt-2">{description}</p>
      </div>
    </Link>
  );
};

export default ProductCard;
