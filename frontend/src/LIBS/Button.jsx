// const Button = ({
//   btntext,
//   className,
//   disabled,
//   onClick,
//   loading,
//   loaderColor,
// }) => {
//   return (
//     <button className={className} disabled={disabled} onClick={onClick}>
//       {loading ? (
//         <div className="loader inline-block w-4 h-4 border-2 border-t-2 border-t-white border-blue-400 rounded-full animate-spin"></div>
//       ) : (
//         btntext
//       )}
//     </button>
//   );
// };



// Button.defaultProps = {
//   className:
//     "bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded",
//   disabled: false,
//   onClick: () => "",
//   loading: false,
//   loaderColor: "",
// };
// export default Button;

const Button = ({
  btntext = "",
  type = "button",
  className = "bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded",
  disabled = false,
  onClick = () => "",
  loading = false,
  icon = null,
  iconPosition = "left",
  ...rest
}) => {
  return (
    <button
      type={type}
      className={`${className} border-none transition-all duration-300 font-roboto  `}
      disabled={disabled || loading}
      onClick={onClick}
      {...rest}
    >
      {loading ? (
        <div className="loader inline-block w-4 h-4 border-2 border-t-2 border-t-white border-blue-400 rounded-full animate-spin"></div>
      ) : (
        <span
          className={`flex items-center transition-all duration-300 justify-center gap-2 ${
            iconPosition === "right" ? "flex-row-reverse" : ""
          }`}
        >
          {icon && <span>{icon}</span>}
          {btntext?.toString()?.toCapitalize()}
        </span>
      )}
    </button>
  );
};

export default Button;
