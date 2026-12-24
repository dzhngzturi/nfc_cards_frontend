export default function PublicSiteStatus({ retry }: { retry?: () => void }) {
  return (
    <div role={retry ? "alert" : "status"} className="mx-auto flex min-h-[45vh] max-w-7xl flex-col items-center justify-center gap-4 bg-white px-5 py-16 text-center text-[#111]">
      <h2 className="text-xl font-bold">
        {retry ? "Съдържанието временно не е достъпно" : "Няма публикувано съдържание"}
      </h2>
      {retry && (
        <>
          <p className="text-sm text-gray-500">Моля, опитай отново след малко.</p>
          <button type="button" onClick={retry} className="rounded-full bg-black px-6 py-3 text-sm font-semibold text-white">
            Опитай отново
          </button>
        </>
      )}
    </div>
  );
}
