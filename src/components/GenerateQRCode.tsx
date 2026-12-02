import React from "react";
import QRCode from "react-qr-code";

interface GenerateQRCodeProps {
  value: string; // URL or text for QR
}

const GenerateQRCode: React.FC<GenerateQRCodeProps> = ({ value }) => {
  return (
    <div className="flex justify-center mb-4">
      <div className="p-3 bg-white rounded-xl">
        <QRCode
          value={value}
          size={200}
          bgColor="#FFFFFF"
          fgColor="#000000"
        />
      </div>
    </div>
  );
};

export default GenerateQRCode;
