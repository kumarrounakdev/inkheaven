import './Button.css'

function Button({ children, href, variant = 'solid', type = 'button', className = '', ...rest }) {
  // make button class name
  let classes = 'button button--' + variant
  if (className) {
    classes = classes + ' ' + className
  }

  // if href is passed then render a link
  if (href) {
    return (
      <a className={classes} href={href} {...rest}>
        {children}
      </a>
    )
  }

  return (
    <button className={classes} type={type} {...rest}>
      {children}
    </button>
  )
}

export default Button
