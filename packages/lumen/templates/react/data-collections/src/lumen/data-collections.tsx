import { Command, DataTable, Input, Pagination, TableCell, Tree, TreeGrid, VirtualList } from '@santi020k/lumen-react'
import type { CSSProperties } from 'react'

const virtualListStyle = { '--ui-list-height': '12rem' } as CSSProperties

export const DataCollectionsRecipe = () => (
  <section className="lumen-recipe lumen-recipe--data-collections">
    <Command>
      <Input aria-label="Filter records" type="search" placeholder="Filter records" />
      <button data-ui-command-item type="button">
        Open docs
      </button>
    </Command>
    <DataTable>
      <table>
        <thead>
          <tr>
            <TableCell header record="title">
              Name
            </TableCell>
            <TableCell header>Status</TableCell>
          </tr>
        </thead>
        <tbody>
          <tr>
            <TableCell record="title">Docs</TableCell>
            <TableCell>Ready</TableCell>
          </tr>
        </tbody>
      </table>
    </DataTable>
    <Tree aria-label="Files">
      <div role="treeitem" aria-expanded="true" tabIndex={0}>
        src
      </div>
      <div role="treeitem" tabIndex={-1}>
        index.ts
      </div>
    </Tree>
    <TreeGrid aria-label="Project status">
      {/* biome-ignore lint/a11y/useSemanticElements: the treegrid host is not a table, so tr and td would be invalid HTML. */}
      <div role="row" tabIndex={0}>
        {/* biome-ignore lint/a11y/useSemanticElements: the treegrid host is not a table, so tr and td would be invalid HTML. */}
        <span role="gridcell" tabIndex={-1}>
          Docs
        </span>
        {/* biome-ignore lint/a11y/useSemanticElements: the treegrid host is not a table, so tr and td would be invalid HTML. */}
        <span role="gridcell" tabIndex={-1}>
          Ready
        </span>
      </div>
    </TreeGrid>
    <VirtualList data-ui-item-size="44" style={virtualListStyle}>
      <div>Row 1</div>
      <div>Row 2</div>
      <div>Row 3</div>
    </VirtualList>
    <Pagination>
      <a href="?page=1">Previous</a>
      <a href="?page=2">Next</a>
    </Pagination>
  </section>
)
