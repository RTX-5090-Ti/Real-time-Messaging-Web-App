import { body } from "express-validator";

export const changePasswordRules = [
  body("currentPassword").isString().bail().notEmpty().withMessage("Nhập mật khẩu hiện tại.")
    .isLength({ max: 1024 }).withMessage("Mật khẩu quá dài."),
  body("newPassword").isString().bail().isLength({ min: 8 }).withMessage("Mật khẩu mới cần ít nhất 8 ký tự.")
    .custom(value => Buffer.byteLength(value, "utf8") <= 72).withMessage("Mật khẩu mới tối đa 72 byte UTF-8.")
    .custom((value, { req }) => value !== req.body.currentPassword).withMessage("Mật khẩu mới phải khác mật khẩu hiện tại."),
  body("confirmPassword").isString().bail()
    .custom((value, { req }) => value === req.body.newPassword).withMessage("Xác nhận mật khẩu mới không khớp."),
];

export const registerRules = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("name là bắt buộc")
    .isLength({
      min: 2,
    })
    .withMessage("name tối  thiểu  2 kí tự"),

  body("email")
    .trim()
    .notEmpty()
    .withMessage("email là bắt buộc")
    .isEmail()
    .withMessage("email không hợp lệ")
    .normalizeEmail(),

  body("password")
    .notEmpty()
    .withMessage("password là bắt buộc")
    .isLength({ min: 6 })
    .withMessage("password tối thiếu 6 kí tự"),
];

export const loginRules = [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("email là bắt buộc")
    .isEmail()
    .withMessage("email không hợp lệ")
    .normalizeEmail(),

  body("password").notEmpty().withMessage("password là bắt buộc"),
];
