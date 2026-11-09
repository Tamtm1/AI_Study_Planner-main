import { ConfigProvider, Modal as AntModal, type ModalProps } from "antd";
import { useState } from "react";

// WebKit can report a stable button while its modal is still scaling into view.
// Keep the existing markup/motion and enable controls after the motion callback.
export function Modal({ open, afterOpenChange, okButtonProps, cancelButtonProps, closable, wrapProps, styles, onOk, ...props }: ModalProps) {
  const [motion, setMotion] = useState({ open, settled: false });
  const { componentDisabled } = ConfigProvider.useConfig();
  if (motion.open !== open) setMotion({ open, settled: false });
  const ready = !!open && motion.open === open && motion.settled;
  const busy = !ready || wrapProps?.["aria-busy"] === true || wrapProps?.["aria-busy"] === "true";
  return <ConfigProvider componentDisabled={componentDisabled || !ready}>
    <AntModal {...props} open={open}
      afterOpenChange={visible => { setMotion({ open, settled: visible }); afterOpenChange?.(visible); }}
      wrapProps={{ ...wrapProps, "aria-busy": busy }}
      closable={closable === false ? false : { ...(typeof closable === "object" ? closable : {}), disabled: !ready || (typeof closable === "object" && closable.disabled) }}
      okButtonProps={{ ...okButtonProps, disabled: !ready || okButtonProps?.disabled }}
      cancelButtonProps={{ ...cancelButtonProps, disabled: !ready || cancelButtonProps?.disabled }}
      styles={info => {
        const existing = typeof styles === "function" ? styles(info) : styles;
        // Custom footer buttons may explicitly override the disabled context.
        return { ...existing, footer: { ...existing?.footer, pointerEvents: ready ? existing?.footer?.pointerEvents : "none" } };
      }}
      onOk={event => { if (ready && !props.confirmLoading) onOk?.(event); }} />
  </ConfigProvider>;
}
