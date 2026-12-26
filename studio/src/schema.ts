import { BadRequestException } from "@nestjs/common";

export type Field = {
  key: string;
  label: string;
  type: "images" | "number" | "switch" | "text";
  default: string | number | boolean | string[];
  min?: number;
  max?: number;
};
export type Widget = { type: string; name: string; fields: Field[] };
export type Block = { type: string; props: Record<string, unknown> };

import config = require("./carousel.json");
export const carousel = config as Widget;
function check(
  condition: unknown,
  message = "组件配置格式错误",
): asserts condition {
  if (!condition) throw new BadRequestException(message);
}
function key(value: string) {
  check(
    typeof value === "string" &&
      /^[a-zA-Z][\w-]{0,49}$/.test(value) &&
      !Object.hasOwnProperty.call(Object.prototype, value) &&
      value !== "prototype",
    "标识须以字母开头，仅支持字母、数字、下划线和短横线",
  );
}
export function title(value: string) {
  check(
    typeof value === "string" && value.trim() && value.length <= 80,
    "名称应为 1 到 80 个字符",
  );
  return value.trim();
}
function validate(f: Field, v: unknown, initial = false) {
  const ok =
    f.type === "images"
      ? Array.isArray(v) &&
        v.length <= (f.max ?? 20) &&
        (initial || v.length >= (f.min ?? 0)) &&
        v.every(
          (x) =>
            typeof x === "string" &&
            x.trim() &&
            x.length <= 2048 &&
            !/^(?!https?:)[a-z]+:/i.test(x.trim()),
        )
      : f.type === "switch"
        ? typeof v === "boolean"
        : f.type === "number"
          ? typeof v === "number" &&
            Number.isFinite(v) &&
            v >= (f.min ?? -Infinity) &&
            v <= (f.max ?? Infinity)
          : f.type === "text" && typeof v === "string" && v.length <= 2000;
  check(ok, "请检查「" + f.label + "」的值或范围");
}
export function widget(w: Widget): Widget {
  check(w && Array.isArray(w.fields) && w.fields.length <= 40);
  key(w.type);
  const fields = w.fields.map((f) => {
    check(f && typeof f === "object");
    key(f.key);
    title(f.label);
    check(
      [f.min, f.max].every((v) => v === undefined || Number.isFinite(v)) &&
        (f.min ?? -Infinity) <= (f.max ?? Infinity),
    );
    if (f.type === "images")
      check(
        [f.min ?? 0, f.max ?? 20].every(
          (n) => Number.isInteger(n) && n >= 0 && n <= 20,
        ) && (f.max ?? 20) > 0,
      );
    validate(f, f.default, true);
    return {
      key: f.key,
      label: f.label,
      type: f.type,
      default: f.default,
      min: f.min,
      max: f.max,
    };
  });
  check(
    new Set(fields.map((f) => f.key)).size === fields.length,
    "字段标识重复",
  );
  if (w.type === "carousel")
    for (const required of carousel.fields) {
      const f = fields.find((x) => x.key === required.key);
      check(
        f?.type === required.type &&
          (required.min === undefined || Number(f.min) >= required.min) &&
          (required.max === undefined || Number(f.max) <= required.max),
        "轮播必需字段或范围不正确",
      );
    }
  return { type: w.type, name: title(w.name), fields };
}
export function blocks(input: Block[], catalog: Widget[]): Block[] {
  check(
    Array.isArray(input) && input.length > 0 && input.length <= 80,
    "请配置 1 到 80 个组件",
  );
  return input.map((b) => {
    const w = catalog.find((x) => x.type === b?.type);
    check(
      w && b.props && typeof b.props === "object" && !Array.isArray(b.props),
      "组件不存在或参数错误",
    );
    return {
      type: w.type,
      props: Object.fromEntries(
        w.fields.map((f) => {
          const value = Object.prototype.hasOwnProperty.call(b.props, f.key)
            ? b.props[f.key]
            : f.default;
          validate(f, value);
          return [f.key, value];
        }),
      ),
    };
  });
}
