import React from "react";
import PropTypes from "prop-types";
import classNames from "../../utils/classNames";

const Label = (props) => {
  const { children, htmlFor = "", className = "" } = props;
  return (
    <label
      htmlFor={htmlFor}
      className={classNames(
        "inline-block self-start cursor-pointer text-sm font-bold text-slate-800",
        className
      )}
    >
      {children}
    </label>
  );
};

Label.propTypes = {
  children: PropTypes.node,
  htmlFor: PropTypes.string,
  className: PropTypes.string,
};

export default Label;
