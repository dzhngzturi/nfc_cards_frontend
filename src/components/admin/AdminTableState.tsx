import type { ReactNode } from "react";

type Props = {
  colSpan: number;
  children: ReactNode;
  className?: string;
};

export default function AdminTableState({
  colSpan,
  children,
  className = "px-5 py-12 text-center text-zinc-500",
}: Props) {
  return (
    <tr>
      <td colSpan={colSpan} className={className}>
        {children}
      </td>
    </tr>
  );
}
