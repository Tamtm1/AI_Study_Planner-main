import { DownOutlined } from "@ant-design/icons";

type MobileTabSelectProps<Value extends string> = {
  label: string;
  value: Value;
  options: ReadonlyArray<{ value: Value; label: string }>;
  onChange: (value: Value) => void;
};

// Small navigation menus use the platform picker on mobile. No floating
// dropdown needs to reposition while the viewport scrolls or regains focus.
export function MobileTabSelect<Value extends string>({ label, value, options, onChange }: MobileTabSelectProps<Value>) {
  return <div className="mobile-tab-select">
    <select aria-label={label} value={value} onChange={event => {
      const option = options.find(item => item.value === event.currentTarget.value);
      if (option) onChange(option.value);
    }}>
      {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>
    <DownOutlined className="mobile-tab-select-icon" aria-hidden="true" />
  </div>;
}
