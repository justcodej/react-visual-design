const test = require("node:test");
const assert = require("node:assert/strict");
const {
  PageService,
  Catalog,
  blocks,
  carousel,
  widget,
} = require("./dist/server");

test("轮播校验、默认值和字段过滤", () => {
  const config = widget(carousel);
  const make = (props) =>
    blocks([{ type: "carousel", props }], [config])[0].props;
  const props = make({ images: ["/a.png"], legacy: true });
  assert.deepEqual(props, {
    images: ["/a.png"],
    height: 360,
    autoplay: true,
    interval: 3000,
    dots: true,
  });
  assert.throws(() => make({ images: [] }));
  assert.throws(() => make({ images: ["/a.png"], height: -1 }));
  assert.throws(() =>
    widget({ ...config, fields: [...config.fields, config.fields[0]] }),
  );
  assert.throws(() => widget({ ...config, type: "__proto__" }));
});

test("模版切换、恢复、冲突与引用保护", async () => {
  const catalog = Object.assign(new Catalog(), {
    id: 1,
    widgets: [carousel],
    home: null,
  });
  const pages = new Map();
  let id = 0;
  const em = {
    findOneOrFail: () => catalog,
    find: () => [...pages.values()],
    create: (Entity, data) => Object.assign(new Entity(), data),
    findOneBy: (_, q) => structuredClone(pages.get(q.id)),
    save: (p) => {
      if (p === catalog) return catalog;
      p.id ??= ++id;
      pages.set(p.id, structuredClone(p));
      return p;
    },
    delete: (_, q) => ({
      affected: pages.get(q.id)?.kind === q.kind && pages.delete(q.id),
    }),
  };
  const service = new PageService({ manager: em, transaction: (fn) => fn(em) });
  const draft = {
    title: "测试",
    blocks: [{ type: "carousel", props: { images: ["/a.jpg"] } }],
  };
  const a = await service.save("home", draft);
  const b = await service.save("home", draft);
  const c = await service.save("custom", draft);
  await service.activate(a.id);
  assert.equal(catalog.home, a.id);
  await assert.rejects(service.remove("home", a.id));
  await service.activate(b.id);
  assert.equal(catalog.home, b.id);
  await assert.rejects(service.activate(c.id));
  await service.save("custom", { ...c, title: "新标题" }, c.id);
  assert.equal((await service.read(c.id)).title, "新标题");
  await assert.rejects(service.save("custom", c, c.id));
  await assert.rejects(service.change("carousel", undefined, true));
  await service.activate(0);
  assert.equal(catalog.home, null);
  await service.remove("home", b.id);
  await assert.rejects(service.read(b.id));
});
