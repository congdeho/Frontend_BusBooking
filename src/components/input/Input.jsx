import { useController } from "react-hook-form";
import PropTypes from "prop-types";
import { withErrorBoundary } from "react-error-boundary";
import ErrorComponent from "../common/ErrorComponent";
import classNames from "../../utils/classNames";

const Input = (props) => {
  const {
    control,
    name,
    type = "text",
    error = "",
    placeholder = "",
    children,
    ...rest
  } = props;

  const { field } = useController({
    control,
    name,
    defaultValue: "",
  });

  const hasError = !!error && error.length > 0;

  return (
    <div className="flex flex-col gap-1 relative">
      <div className="relative">
        <input
          id={name}
          type={type}
          {...field}
          {...rest}
          placeholder={placeholder}
          className={classNames(
            "w-full min-h-[56px] rounded-xl border bg-white px-4 py-3 text-sm font-medium text-slate-900 outline-none transition duration-200 placeholder:text-slate-400 hover:border-slate-300 focus:ring-4",
            hasError
              ? "border-rose-400 text-rose-700 focus:border-rose-500 focus:ring-rose-100"
              : "border-slate-200 focus:border-primary-500 focus:ring-primary-100",
            children ? "pr-14" : ""
          )}
        />

        {children && (
          <span className="absolute right-4 top-1/2 -translate-y-1/2 cursor-pointer select-none text-slate-400 transition hover:text-primary-600">
            {children}
          </span>
        )}
      </div>

      {hasError && (
        <span className="text-sm font-medium text-error mt-0.5">
          {error}
        </span>
      )}
    </div>
  );
};

Input.propTypes = {
  name: PropTypes.string.isRequired,
  type: PropTypes.string,
  error: PropTypes.string,
  control: PropTypes.any.isRequired,
  placeholder: PropTypes.string,
  children: PropTypes.node,
};

export default withErrorBoundary(Input, {
  FallbackComponent: ErrorComponent,
});
