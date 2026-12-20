export function TokenReference({ value, toast }: { value?: string; toast: (s: string) => void }) {
  if (!value) return <span>尚未记录</span>;
  const label = value.length > 24 ? value.slice(0, 10) + "…" + value.slice(-6) : value;
  return (
    <span className="pi-ref">
      <span title={value}>{label}</span>
      <button
        type="button"
        aria-label={"复制 " + value}
        title="复制完整引用"
        onClick={(e) => {
          e.stopPropagation();
          if (!navigator.clipboard?.writeText) {
            toast("请展开完整值复制");
            return;
          }
          void navigator.clipboard
            .writeText(value)
            .then(() => toast("已复制"))
            .catch(() => toast("请展开完整值复制"));
        }}
      >
        复制
      </button>
      <details onClick={(e) => e.stopPropagation()}>
        <summary>完整值</summary>
        <code>{value}</code>
      </details>
    </span>
  );
}
