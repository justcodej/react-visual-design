import {
  Body,
  Controller,
  Module,
  Get,
  Post,
  Put,
  Delete,
  Param,
  ParseIntPipe,
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  DynamicModule,
  ModuleMetadata,
} from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import {
  Column,
  Entity,
  PrimaryColumn,
  PrimaryGeneratedColumn,
  DataSource,
  EntityManager,
} from "typeorm";
import { blocks, widget, title, carousel, Block, Widget } from "./schema";
export * from "./schema";

@Entity("page_catalog")
export class Catalog {
  @PrimaryColumn() id!: number;
  @Column("json") widgets!: Widget[];
  @Column("int", { nullable: true }) home!: number | null;
}
@Entity("page_templates")
export class Page {
  @PrimaryGeneratedColumn() id!: number;
  @Column({ length: 16 }) kind!: string;
  @Column({ length: 80 }) title!: string;
  @Column("json") blocks!: Block[];
  @Column({ default: 1 }) revision!: number;
}

@Injectable()
export class PageService {
  constructor(private db: DataSource) {}
  async onModuleInit() {
    await this.db
      .createQueryBuilder()
      .insert()
      .into(Catalog)
      .values({ id: 1, widgets: [carousel] })
      .orIgnore()
      .execute();
  }
  catalog() {
    return this.db.manager.findOneByOrFail(Catalog, { id: 1 });
  }
  // Serialize catalog changes and page writes so references cannot become dangling.
  write<T>(fn: (em: EntityManager, c: Catalog) => Promise<T>) {
    return this.db.transaction(async (em) =>
      fn(
        em,
        await em.findOneOrFail(Catalog, {
          where: { id: 1 },
          lock: { mode: "pessimistic_write" },
        }),
      ),
    );
  }
  change(type: string | undefined, data?: Widget, remove = false) {
    return this.write(async (em, c) => {
      const index = c.widgets.findIndex((w) => w.type === type);
      if (type !== undefined && index < 0) throw new NotFoundException();
      if (remove) {
        const pages = await em.find(Page);
        if (pages.some((p) => p.blocks.some((b) => b.type === type)))
          throw new ConflictException("组件已被模版引用");
        c.widgets.splice(index, 1);
      } else {
        const item = widget(data!);
        if (type === undefined) {
          if (c.widgets.some((w) => w.type === item.type))
            throw new ConflictException("组件标识已存在");
          c.widgets.push(item);
        } else {
          if (type !== item.type)
            throw new BadRequestException("不能修改组件标识");
          c.widgets[index] = item;
          for (const p of await em.find(Page)) {
            if (p.blocks.some((b) => b.type === type))
              blocks(p.blocks, c.widgets);
          }
        }
      }
      await em.save(c);
      return c.widgets;
    });
  }
  async list(kind: string) {
    const pages = await this.db.manager.find(Page, {
      where: { kind },
      order: { id: "DESC" },
    });
    const { home } = await this.catalog();
    return pages.map((p) => ({ ...p, active: p.id === home }));
  }
  async read(id: number, em = this.db.manager) {
    const p = await em.findOneBy(Page, { id });
    if (!p) throw new NotFoundException("模版不存在");
    return p;
  }
  save(
    kind: string,
    data: Pick<Page, "title" | "blocks" | "revision">,
    id?: number,
  ) {
    return this.write(async (em, c) => {
      const p =
        id === undefined
          ? em.create(Page, { kind, revision: 1 })
          : await this.read(id, em);
      if (p.kind !== kind) throw new NotFoundException();
      if (id !== undefined) {
        if (data?.revision !== p.revision)
          throw new ConflictException("模版已更新，请刷新后再编辑");
        p.revision++;
      }
      p.title = title(data?.title);
      p.blocks = blocks(data.blocks, c.widgets);
      return em.save(p);
    });
  }
  activate(id: number) {
    return this.write(async (em, c) => {
      if (id && (await this.read(id, em)).kind !== "home")
        throw new BadRequestException("仅首页模版可应用");
      c.home = id || null;
      await em.save(c);
      return { home: c.home };
    });
  }
  remove(kind: string, id: number) {
    return this.write(async (em, c) => {
      if (id === c.home) throw new ConflictException("请先切换首页");
      if (!(await em.delete(Page, { kind, id })).affected)
        throw new NotFoundException();
      return { id };
    });
  }
}
type Options = Pick<ModuleMetadata, "imports" | "providers"> & {
  adminPath?: string;
  clientPath?: string;
  authorize: (
    area: "home" | "custom" | "widgets",
    write: boolean,
  ) => MethodDecorator;
};
@Module({})
export class PageModule {
  static register({
    imports = [],
    providers = [],
    adminPath = "admin/v1/design",
    clientPath = "client/v1/design",
    authorize,
  }: Options): DynamicModule {
    @Controller(clientPath)
    class Client {
      constructor(private service: PageService) {}
      @Get("home") async home() {
        const { home } = await this.service.catalog();
        return home ? this.service.read(home) : null;
      }
      @Get(":id") page(@Param("id", ParseIntPipe) id: number) {
        return this.service.read(id);
      }
    }
    @Controller(adminPath + "/widgets")
    class Widgets {
      constructor(private service: PageService) {}
      @Get() @authorize("widgets", false) async list() {
        return (await this.service.catalog()).widgets;
      }
      @Post() @authorize("widgets", true) create(@Body() data: Widget) {
        return this.service.change(undefined, data);
      }
      @Put(":type") @authorize("widgets", true) update(
        @Param("type") type: string,
        @Body() data: Widget,
      ) {
        return this.service.change(type, data);
      }
      @Delete(":type") @authorize("widgets", true) remove(
        @Param("type") type: string,
      ) {
        return this.service.change(type, undefined, true);
      }
    }
    function pages(kind: "home" | "custom") {
      @Controller(adminPath + "/" + kind)
      class Pages {
        constructor(private service: PageService) {}
        @Get("catalog") @authorize(kind, false) async catalog() {
          return (await this.service.catalog()).widgets;
        }
        @Get() @authorize(kind, false) list() {
          return this.service.list(kind);
        }
        @Post() @authorize(kind, true) create(
          @Body() data: Pick<Page, "title" | "blocks" | "revision">,
        ) {
          return this.service.save(kind, data);
        }
        @Put(":id") @authorize(kind, true) update(
          @Param("id", ParseIntPipe) id: number,
          @Body() data: Pick<Page, "title" | "blocks" | "revision">,
        ) {
          return this.service.save(kind, data, id);
        }
        @Delete(":id") @authorize(kind, true) remove(
          @Param("id", ParseIntPipe) id: number,
        ) {
          return this.service.remove(kind, id);
        }
      }
      return Pages;
    }
    @Controller(adminPath)
    class Home {
      constructor(private service: PageService) {}
      @Put("active/:id") @authorize("home", true) activate(
        @Param("id", ParseIntPipe) id: number,
      ) {
        return this.service.activate(id);
      }
    }
    return {
      module: PageModule,
      imports: [...imports, TypeOrmModule.forFeature([Catalog, Page])],
      providers: [...providers, PageService],
      controllers: [Client, Widgets, pages("home"), pages("custom"), Home],
      exports: [PageService],
    };
  }
}
