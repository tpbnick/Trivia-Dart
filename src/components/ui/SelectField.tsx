import type { CSSProperties } from "react";

export interface SelectOption {
	value: string;
	label: string;
	style?: CSSProperties;
}

interface SelectFieldProps {
	id: string;
	label: string;
	value: string;
	options: readonly SelectOption[];
	onChange: (value: string) => void;
	selectStyle?: CSSProperties;
}

const SelectField = ({ id, label, value, options, onChange, selectStyle }: SelectFieldProps) => (
	<fieldset className="fieldset gap-1.5">
		<label
			htmlFor={id}
			className="label py-0 text-xs font-semibold uppercase tracking-wide text-base-content/70"
		>
			{label}
		</label>
		<select
			id={id}
			value={value}
			onChange={(event) => onChange(event.target.value)}
			style={selectStyle}
			className="select w-full bg-base-100"
		>
			{options.map((option) => (
				<option key={option.value} value={option.value} style={option.style}>
					{option.label}
				</option>
			))}
		</select>
	</fieldset>
);

export default SelectField;
