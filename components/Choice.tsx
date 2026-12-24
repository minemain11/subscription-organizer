// 여러 개 중 하나를 고르는 버튼. 실제로는 라디오 버튼이라 키보드 화살표로도 고를 수 있다.
export default function Choice({
  label,
  name,
  options,
  defaultValue,
}: {
  label: string;
  name: string;
  options: { value: string; text: string }[];
  defaultValue: string;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 font-medium">{label}</legend>
      <div className="flex gap-1 rounded-lg bg-wash p-1">
        {options.map((option) => (
          <label key={option.value} className="flex-1">
            <input
              type="radio"
              name={name}
              value={option.value}
              defaultChecked={option.value === defaultValue}
              className="peer sr-only"
            />
            <span className="flex min-h-9 items-center justify-center rounded-md text-soft peer-checked:bg-ink peer-checked:font-medium peer-checked:text-paper peer-focus-visible:outline-2 peer-focus-visible:outline-link">
              {option.text}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
