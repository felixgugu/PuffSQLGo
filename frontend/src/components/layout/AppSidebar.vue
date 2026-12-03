<template>
  <aside ref="sidebarRootRef" class="h-full bg-dark-850 flex flex-col overflow-hidden select-none border-r border-dark-700 relative">
    <!-- Sidebar Header -->
    <div class="h-9 px-3 border-b border-dark-700 flex items-center justify-between text-xs uppercase tracking-wider text-dark-400 bg-dark-850 flex-shrink-0">
      <div class="flex items-center space-x-1.5">
        <Server class="w-3.5 h-3.5 text-accent" />
        <span>Explorer</span>
      </div>
      <div class="flex items-center space-x-1">
        <SqButton
          size="sm"
          :aria-label="$t('results.locateInExplorer')"
          :v-tooltip.bottom="$t('results.locateInExplorer')"
          @click="handleLocateCurrentTable"
        >
          <template #icon><Compass class="w-3.5 h-3.5" /></template>
        </SqButton>
        <SqButton
          size="sm"
          :aria-label="$t('sidebar.newConnection')"
          :v-tooltip.bottom="$t('sidebar.newConnection')"
          @click="$emit('open-connection-modal')"
        >
          <template #icon><Plus class="w-3.5 h-3.5" /></template>
        </SqButton>
        <SqButton
          size="sm"
          :loading="isRefreshing"
          :aria-label="$t('sidebar.refresh')"
          :v-tooltip.bottom="$t('sidebar.refresh')"
          @click="refreshCurrent"
        >
          <template #icon><RefreshCw class="w-3.5 h-3.5" /></template>
        </SqButton>
        <SqButton
          size="sm"
          :aria-label="$t('common.collapse')"
          :v-tooltip.bottom="$t('common.collapse')"
          @click="handleCollapseAll"
        >
          <template #icon><ChevronsUp class="w-3.5 h-3.5" /></template>
        </SqButton>
      </div>
    </div>

    <!-- Filter: first the kind of node, then the value to look for -->
    <div ref="filterContainerRef" class="p-2 border-b border-dark-700 flex-shrink-0 relative">
      <div class="mb-1.5">
        <SqSelect
          v-model="filterKind"
          :options="filterKindOptions"
          option-label="label"
          option-value="value"
          size="sm"
          class="w-full"
          :aria-label="$t('sidebar.filterKind')"
        />
      </div>
      <SqInput
          ref="filterInputRef"
          v-model="filterQuery"
          @keydown.enter.stop="handleKeyEnter"
          @keydown.down.prevent="handleKeyDown"
          @keydown.up.prevent="handleKeyUp"
          @keydown.esc.stop="handleKeyEsc"
          @blur="handleInputBlur"
          :placeholder="filterPlaceholder"
          size="sm"
          class="w-full"
        >
          <template #prefix>
            <Search class="w-3.5 h-3.5 text-dark-500" />
          </template>
          <!-- Right Buttons inside Input -->
          <template #suffix>
            <div class="flex items-center space-x-0.5">
          <!-- Clear Button (X) -->
          <button
            v-if="filterQuery"
            type="button"
            @click.stop="clearFilter"
            class="p-0.5 text-dark-400 hover:text-dark-100 hover:bg-dark-750 rounded transition-colors"
            :title="$t('sidebar.filterClear')"
          >
            <X class="w-3 h-3" />
          </button>

          <!-- ComboBox Dropdown Toggle Arrow -->
          <button
            type="button"
            @click.stop="toggleHistoryDropdown"
            :class="[
              'p-0.5 rounded transition-colors',
              isHistoryDropdownOpen ? 'text-accent bg-dark-750' : 'text-dark-400 hover:text-dark-200 hover:bg-dark-750'
            ]"
            :title="$t('sidebar.filterHistory')"
          >
            <ChevronDown :class="['w-3 h-3 transition-transform duration-150', isHistoryDropdownOpen ? 'rotate-180' : '']" />
          </button>
        </div>
        </template>
      </SqInput>

      <!-- ComboBox Dropdown Menu -->
      <div
        v-if="isHistoryDropdownOpen"
        class="absolute left-2 right-2 top-full mt-1 z-50 bg-raised border border-dark-700 rounded shadow-raised py-1 text-xs font-sans text-dark-200 select-none overflow-hidden"
      >
        <!-- Dropdown Header -->
        <div class="px-2.5 py-1 text-xxs text-dark-400 border-b border-dark-750 flex items-center justify-between font-sans">
          <span class="flex items-center space-x-1">
            <History class="w-3 h-3 text-accent" />
            <span>{{ $t('sidebar.filterHistoryTitle') }}</span>
          </span>
          <span v-if="filterHistory.length > 0" class="text-xxs px-1 py-0.5 bg-dark-700 text-dark-300 rounded font-sans">
            {{ filterHistory.length }}
          </span>
        </div>

        <!-- History List -->
        <div
          v-if="filterHistory.length > 0"
          ref="historyListRef"
          class="max-h-56 overflow-y-auto py-0.5 font-sans"
        >
          <div
            v-for="(item, idx) in filterHistory"
            :key="item"
            @mousedown.prevent
            @click="selectHistoryItem(item)"
            @mouseenter="highlightedHistoryIndex = idx"
            :class="[
              'px-2.5 py-1.5 flex items-center justify-between cursor-pointer group transition-colors',
              highlightedHistoryIndex === idx
                ? 'bg-dark-700 text-dark-100'
                : 'hover:bg-dark-750 text-dark-300'
            ]"
          >
            <div class="flex items-center space-x-2 min-w-0 flex-1 mr-2">
              <Clock class="w-3 h-3 text-dark-500 group-hover:text-dark-400 flex-shrink-0" />
              <span class="text-xs truncate">{{ item }}</span>
            </div>
            <button
              type="button"
              @click.stop="handleRemoveHistoryItem(item)"
              class="p-0.5 text-dark-500 hover:text-danger rounded opacity-0 group-hover:opacity-100 transition-all flex-shrink-0"
              :title="$t('sidebar.deleteHistoryItem')"
            >
              <X class="w-3 h-3" />
            </button>
          </div>
        </div>

        <!-- Empty State -->
        <div v-else class="px-3 py-4 text-center text-dark-500 text-xs font-sans">
          {{ $t('sidebar.noFilterHistory') }}
        </div>

        <!-- Dropdown Footer -->
        <div
          v-if="filterHistory.length > 0"
          class="border-t border-dark-750 px-2.5 py-1 flex items-center justify-between bg-dark-850/60 font-sans"
        >
          <span class="text-xxs text-dark-500">{{ $t('sidebar.pressEnterToApply') }}</span>
          <button
            type="button"
            @mousedown.prevent
            @click.stop="handleClearAllHistory"
            class="text-xxs text-dark-400 hover:text-danger transition-colors"
          >
            {{ $t('sidebar.clearAllHistory') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Tree Content Area -->
    <div class="flex-1 overflow-y-auto px-1.5 py-2 text-xs font-sans">
      <!-- Section: Connections -->
      <div
        v-for="conn in connectionStore.connections"
        :key="conn.id"
        class="mb-2"
      >
        <!-- Connection Header Item -->
        <div
          @click="toggleConnectionExpand(conn.id)"
          @contextmenu.prevent="openConnContextMenu($event, conn)"
          :class="[
            'flex items-center space-x-1 px-1.5 py-1 rounded cursor-pointer group transition-colors relative',
            connectionStore.activeConnectionId === conn.id ? 'bg-dark-800 text-dark-100' : 'hover:bg-dark-750 text-dark-300'
          ]"
          :title="`${conn.name} - 點擊展開/收合 (切換工作連線請使用上方選單)`"
        >
          <!-- Direction chevron -->
          <button
            type="button"
            @click.stop="toggleConnectionExpand(conn.id)"
            class="p-0.5 hover:bg-dark-700 text-dark-500 hover:text-dark-200 rounded transition-colors flex-shrink-0 flex items-center justify-center"
            :title="$t('sidebar.expandCollapse')"
          >
            <component
              :is="isConnectionExpanded(conn.id) ? ChevronDown : ChevronRight"
              class="w-3 h-3"
            />
          </button>
          <Server
            :class="[
              'w-3.5 h-3.5 flex-shrink-0',
              connectionStore.activeConnectionId === conn.id && connectionStore.status === 'connected'
                ? 'text-ok'
                : 'text-dark-500'
            ]"
          />

          <span
            class="font-sans truncate flex-1"
            :style="getConnectionNameStyle(conn)"
          >{{ conn.name }}</span>

          <!-- Status indicator (when active in workspace) -->
          <SqChip
            v-if="connectionStore.activeConnectionId === conn.id && connectionStore.status === 'connected'"
            tone="ok"
            :label="$t('sidebar.inUse')"
            class="mr-1"
            :title="$t('sidebar.currentActiveConn')"
          />

          <!-- Action Buttons on Hover -->
          <div
            class="hidden group-hover:flex items-center space-x-0.5 flex-shrink-0 ml-1"
            @click.stop
          >
            <!-- Refresh connection -->
            <button
              type="button"
              @click.stop="handleRefreshConn(conn)"
              class="p-1 hover:bg-dark-700 text-dark-400 hover:text-dark-200 rounded transition-colors"
              :title="$t('sidebar.refresh')"
            >
              <RotateCw :class="['w-3 h-3', refreshingConnId === conn.id ? 'animate-spin text-accent' : '']" />
            </button>

            <!-- Edit Connection Settings -->
            <button
              type="button"
              @click.stop="handleEditConn(conn)"
              class="p-1 hover:bg-dark-700 text-dark-400 hover:text-dark-200 rounded transition-colors"
              :title="$t('sidebar.editConnection')"
            >
              <Settings class="w-3 h-3" />
            </button>
          </div>
        </div>

        <!-- Connection Children: Databases -->
        <div v-if="isConnectionExpanded(conn.id)" class="pl-3.5 mt-1 space-y-0.5 border-l border-dark-750 ml-2">
          <div
            v-for="db in getFilteredDatabases(conn.id)"
            :key="db"
            class="space-y-0.5"
          >
            <!-- Database Item -->
            <div
              @click="handleDatabaseRowClick($event, conn, db)"
              @contextmenu.prevent="openDbContextMenu($event, conn, db)"
              @mouseenter="setHovered(db)"
              @mouseleave="clearHovered"
              :class="[
                'flex items-center space-x-1 px-1.5 py-0.5 rounded cursor-pointer transition-colors group',
                connectionStore.activeConnectionId === conn.id && connectionStore.activeDatabase === db
                  ? 'bg-dark-750 text-dark-100'
                  : 'text-dark-300 hover:bg-dark-750 hover:text-dark-100'
              ]"
              :title="`${db} - ${$t('sidebar.expandCollapse')}，${$t('sidebar.ctrlClickUseDatabase')}，右鍵開啟選單`"
            >
              <!-- Direction Chevron Button -->
              <button
                type="button"
                @click.stop="toggleDatabaseExpand(conn.id, db)"
                class="p-0.5 hover:bg-dark-700 text-dark-500 hover:text-dark-200 rounded transition-colors flex-shrink-0 flex items-center justify-center"
                :title="$t('sidebar.expandCollapse')"
              >
                <component
                  :is="isDatabaseExpanded(conn.id, db) ? ChevronDown : ChevronRight"
                  class="w-2.5 h-2.5"
                />
              </button>
              <Database class="w-3 h-3 text-dark-400 flex-shrink-0" />
              <span class="truncate flex-1">{{ db }}</span>
              <!-- Active database indicator -->
              <span
                v-if="connectionStore.activeConnectionId === conn.id && connectionStore.activeDatabase === db"
                class="text-xxs px-1.5 py-0.5 rounded bg-dark-750 text-dark-300 font-sans border border-dark-700 flex-shrink-0 mr-1"
                :title="$t('sidebar.currentActiveDb')"
              >
                {{ $t('sidebar.inUse') }}
              </span>
            </div>

            <!-- Database Categories & Object Tree -->
            <div v-if="isDatabaseExpanded(conn.id, db)" class="pl-3.5 border-l border-dark-750 ml-2 space-y-1">
              <!-- Loading state -->
              <div
                v-if="loadingTablesByDb[`${conn.id}:${db}`] || schemaStore.loadingRoutinesByDb[`${conn.id}:${db}`]"
                class="py-1 px-1.5 text-xxs text-dark-400 flex items-center space-x-1.5"
              >
                <RotateCw class="w-3 h-3 animate-spin text-accent" />
                <span>{{ $t('sidebar.loadingObjects') }}</span>
              </div>

              <div v-else class="space-y-1">
                <!-- 1. 資料表 (Tables) -->
                <div class="space-y-0.5">
                  <div
                    @click="toggleFolder(conn.id, db, 'tables')"
                    class="flex items-center space-x-1 px-1.5 py-0.5 rounded cursor-pointer text-dark-400 hover:text-dark-200 hover:bg-dark-750 transition-colors"
                  >
                    <component
                      :is="isFolderExpanded(conn.id, db, 'tables') ? ChevronDown : ChevronRight"
                      class="w-2.5 h-2.5 text-dark-500"
                    />
                    <component
                      :is="isFolderExpanded(conn.id, db, 'tables') ? FolderOpen : Folder"
                      class="w-3 h-3 text-accent"
                    />
                    <span class="font-sans text-dark-200">{{ $t('sidebar.tables') }}</span>
                    <span class="text-xxs text-dark-500 font-sans">({{ getFilteredTables(conn.id, db).length }})</span>
                  </div>

                  <!-- Tables List -->
                  <div
                    v-if="isFolderExpanded(conn.id, db, 'tables')"
                    class="pl-3.5 border-l border-dark-750 ml-2 space-y-0.5"
                  >
                    <div
                      v-if="getFilteredTables(conn.id, db).length === 0"
                      class="py-0.5 px-1.5 text-xxs text-dark-500 italic"
                    >
                      {{ $t('sidebar.noTables') }}
                    </div>

                    <div
                      v-else
                      v-for="table in getFilteredTables(conn.id, db)"
                      :key="`${conn.id}:${db}:${table.schema}.${table.name}`"
                      class="space-y-0.5"
                    >
                      <!-- Table Item -->
                      <div
                        :id="`tree-node-${tableKey(conn.id, db, table.schema, table.name)}`"
                        draggable="true"
                        @dragstart="handleTableDragStart($event, conn.id, db, table.schema, table.name)"
                        @click="handleTableRowClick($event, conn.id, db, table.schema, table.name)"
                        @contextmenu.prevent="openContextMenu($event, conn.id, db, table.schema, table.name, 'TABLE')"
                        @mouseenter="setHovered(table.name)"
                        @mouseleave="clearHovered"
                        :class="[
                          'flex items-center space-x-1 px-1.5 py-0.5 rounded cursor-pointer select-none group transition-all duration-150',
                          activeLocatedKey === tableKey(conn.id, db, table.schema, table.name)
                            ? 'bg-brand-500/10 text-accent'
                            : 'hover:bg-dark-750 text-dark-300 hover:text-dark-100'
                        ]"
                        :title="`${table.schema}.${table.name} (Table) - ${$t('sidebar.ctrlClickOpenData')}`"
                      >
                        <component
                          :is="isTableExpanded(conn.id, db, table.schema, table.name) ? ChevronDown : ChevronRight"
                          class="w-2.5 h-2.5 text-dark-500 group-hover:text-dark-300 flex-shrink-0"
                        />
                        <Table2 class="w-3 h-3 text-accent flex-shrink-0" />
                        <span v-if="connectionStore.getDialectFor(conn.id).showSchema" class="text-dark-400 text-xxs flex-shrink-0">{{ table.schema }}.</span>
                        <span class="truncate flex-1">{{ table.name }}</span>
                        <span
                          v-if="activeLocatedKey === tableKey(conn.id, db, table.schema, table.name)"
                          class="text-xxs px-1.5 py-0.5 bg-dark-750 text-dark-300 border border-dark-700 rounded font-sans flex-shrink-0 ml-1"
                        >
                          {{ $t('sidebar.located') }}
                        </span>
                      </div>

                      <!-- Columns List -->
                      <div
                        v-if="isTableExpanded(conn.id, db, table.schema, table.name)"
                        class="pl-3.5 border-l border-dark-750 ml-2 space-y-0.5"
                      >
                        <div
                          v-if="loadingColumns[tableKey(conn.id, db, table.schema, table.name)]"
                          class="py-0.5 px-1 text-xxs text-dark-400 flex items-center space-x-1.5"
                        >
                          <RotateCw class="w-2.5 h-2.5 animate-spin text-accent" />
                          <span>{{ $t('sidebar.loadingObjects') }}</span>
                        </div>

                        <div
                          v-else-if="getVisibleColumns(conn.id, db, table.schema, table.name).length === 0"
                          class="py-0.5 px-1 text-xxs text-dark-500 italic"
                        >
                          {{ $t('sidebar.noColumns') }}
                        </div>

                        <div
                          v-else
                          v-for="col in getVisibleColumns(conn.id, db, table.schema, table.name)"
                          :key="col.name"
                          @dblclick.stop="handleColumnDoubleClick(col)"
                          @contextmenu.prevent="openColumnContextMenu($event, col, conn.id, db, table.schema, table.name, true)"
                          @mouseenter="setHovered(col.name)"
                          @mouseleave="clearHovered"
                          class="flex items-center space-x-1.5 px-1.5 py-0.5 text-xxs rounded cursor-pointer select-none transition-colors group"
                          :class="[
                            isPendingColumn(col.name)
                              ? 'bg-brand-500/10 text-accent'
                              : 'text-dark-400 hover:text-dark-100 hover:bg-dark-750/70'
                          ]"
                          :title="[
                            $t('sidebar.doubleClickToPaste', { name: col.name }),
                            col.description || '',
                            col.dataType,
                          ].filter(Boolean).join(' · ')"
                        >
                          <Key v-if="col.isPrimaryKey" class="w-2.5 h-2.5 text-warn flex-shrink-0" />
                          <Columns v-else class="w-2.5 h-2.5 text-dark-500 group-hover:text-dark-300 flex-shrink-0" />
                          <span :class="[col.isPrimaryKey ? 'text-warn' : 'text-dark-300 group-hover:text-dark-100']" class="truncate flex-1">
                            {{ col.name }}
                          </span>
                          <span
                            v-if="col.description"
                            class="text-dark-500 truncate max-w-[100px]"
                            :title="col.description"
                          >
                            {{ col.description }}
                          </span>
                          <span class="text-dark-500 lowercase font-sans text-xxs flex-shrink-0">
                            {{ col.dataType }}
                          </span>
                          <span
                            v-if="isPendingColumn(col.name)"
                            class="text-xxs px-1.5 py-0.5 bg-dark-750 text-dark-300 rounded border border-dark-700 flex-shrink-0"
                          >
                            {{ $t('sidebar.pendingPaste') }}
                          </span>
                        </div>

                        <!-- Constraints, indexes and triggers: no folders, the icon colour is the kind -->
                        <ExplorerObjectRows
                          :constraints="getTableObjects(conn.id, db, table.schema, table.name)?.constraints ?? []"
                          :indexes="getTableObjects(conn.id, db, table.schema, table.name)?.indexes ?? []"
                          :triggers="getTableObjects(conn.id, db, table.schema, table.name)?.triggers ?? []"
                          @hover="handleObjectHover"
                          @open="(kind, name) => handleExplorerObjectOpen(kind, name, conn.id, db, table.schema, table.name)"
                          @contextmenu="(event, kind, name) => openExplorerObjectContextMenu(event, kind, name, conn.id, db, table.schema, table.name)"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <!-- 2. 檢視表 (Views) -->
                <div class="space-y-0.5">
                  <div
                    @click="toggleFolder(conn.id, db, 'views')"
                    class="flex items-center space-x-1 px-1.5 py-0.5 rounded cursor-pointer text-dark-400 hover:text-dark-200 hover:bg-dark-750 transition-colors"
                  >
                    <component
                      :is="isFolderExpanded(conn.id, db, 'views') ? ChevronDown : ChevronRight"
                      class="w-2.5 h-2.5 text-dark-500"
                    />
                    <component
                      :is="isFolderExpanded(conn.id, db, 'views') ? FolderOpen : Folder"
                      class="w-3 h-3 text-dark-400"
                    />
                    <span class="font-sans text-dark-200">{{ $t('sidebar.views') }}</span>
                    <span class="text-xxs text-dark-500 font-sans">({{ getFilteredViews(conn.id, db).length }})</span>
                  </div>

                  <!-- Views List -->
                  <div
                    v-if="isFolderExpanded(conn.id, db, 'views')"
                    class="pl-3.5 border-l border-dark-750 ml-2 space-y-0.5"
                  >
                    <div
                      v-if="getFilteredViews(conn.id, db).length === 0"
                      class="py-0.5 px-1.5 text-xxs text-dark-500 italic"
                    >
                      {{ $t('sidebar.noViews') }}
                    </div>

                    <div
                      v-else
                      v-for="view in getFilteredViews(conn.id, db)"
                      :key="`${conn.id}:${db}:${view.schema}.${view.name}`"
                      class="space-y-0.5"
                    >
                      <!-- View Item -->
                      <div
                        :id="`tree-node-${tableKey(conn.id, db, view.schema, view.name)}`"
                        draggable="true"
                        @dragstart="handleTableDragStart($event, conn.id, db, view.schema, view.name)"
                        @click="handleTableRowClick($event, conn.id, db, view.schema, view.name)"
                        @contextmenu.prevent="openContextMenu($event, conn.id, db, view.schema, view.name, 'VIEW')"
                        @mouseenter="setHovered(view.name)"
                        @mouseleave="clearHovered"
                        :class="[
                          'flex items-center space-x-1 px-1.5 py-0.5 rounded cursor-pointer select-none group transition-all duration-150',
                          activeLocatedKey === tableKey(conn.id, db, view.schema, view.name)
                            ? 'bg-dark-750 text-dark-100'
                            : 'hover:bg-dark-750 text-dark-300 hover:text-dark-100'
                        ]"
                        :title="`${view.schema}.${view.name} (View) - ${$t('sidebar.ctrlClickOpenData')}`"
                      >
                        <component
                          :is="isTableExpanded(conn.id, db, view.schema, view.name) ? ChevronDown : ChevronRight"
                          class="w-2.5 h-2.5 text-dark-500 group-hover:text-dark-300 flex-shrink-0"
                        />
                        <FileText class="w-3 h-3 text-dark-400 flex-shrink-0" />
                        <span v-if="connectionStore.getDialectFor(conn.id).showSchema" class="text-dark-400 text-xxs flex-shrink-0">{{ view.schema }}.</span>
                        <span class="truncate flex-1">{{ view.name }}</span>
                        <span
                          v-if="activeLocatedKey === tableKey(conn.id, db, view.schema, view.name)"
                          class="text-xxs px-1.5 py-0.5 bg-dark-750 text-dark-300 border border-dark-700 rounded font-sans flex-shrink-0 ml-1"
                        >
                          {{ $t('sidebar.located') }}
                        </span>
                      </div>

                      <!-- View Columns -->
                      <div
                        v-if="isTableExpanded(conn.id, db, view.schema, view.name)"
                        class="pl-3.5 border-l border-dark-750 ml-2 space-y-0.5"
                      >
                        <div
                          v-if="loadingColumns[tableKey(conn.id, db, view.schema, view.name)]"
                          class="py-0.5 px-1 text-xxs text-dark-400 flex items-center space-x-1.5"
                        >
                          <RotateCw class="w-2.5 h-2.5 animate-spin text-accent" />
                          <span>{{ $t('sidebar.loadingObjects') }}</span>
                        </div>

                        <div
                          v-else-if="getVisibleColumns(conn.id, db, view.schema, view.name).length === 0"
                          class="py-0.5 px-1 text-xxs text-dark-500 italic"
                        >
                          {{ $t('sidebar.noColumns') }}
                        </div>

                        <div
                          v-else
                          v-for="col in getVisibleColumns(conn.id, db, view.schema, view.name)"
                          :key="col.name"
                          @dblclick.stop="handleColumnDoubleClick(col)"
                          @contextmenu.prevent="openColumnContextMenu($event, col, conn.id, db, view.schema, view.name, false)"
                          @mouseenter="setHovered(col.name)"
                          @mouseleave="clearHovered"
                          class="flex items-center space-x-1.5 px-1.5 py-0.5 text-xxs rounded cursor-pointer select-none transition-colors group"
                          :class="[
                            isPendingColumn(col.name)
                              ? 'bg-brand-500/10 text-accent'
                              : 'text-dark-400 hover:text-dark-100 hover:bg-dark-750/70'
                          ]"
                          :title="$t('sidebar.doubleClickToPaste', { name: col.name })"
                        >
                          <Columns class="w-2.5 h-2.5 text-dark-500 group-hover:text-dark-300 flex-shrink-0" />
                          <span class="text-dark-300 group-hover:text-dark-100 truncate flex-1">
                            {{ col.name }}
                          </span>
                          <span class="text-dark-500 lowercase font-sans text-xxs flex-shrink-0">
                            {{ col.dataType }}
                          </span>
                        </div>

                        <!-- Indexed views keep their indexes and INSTEAD OF triggers here too -->
                        <ExplorerObjectRows
                          :constraints="getTableObjects(conn.id, db, view.schema, view.name)?.constraints ?? []"
                          :indexes="getTableObjects(conn.id, db, view.schema, view.name)?.indexes ?? []"
                          :triggers="getTableObjects(conn.id, db, view.schema, view.name)?.triggers ?? []"
                          @hover="handleObjectHover"
                          @open="(kind, name) => handleExplorerObjectOpen(kind, name, conn.id, db, view.schema, view.name)"
                          @contextmenu="(event, kind, name) => openExplorerObjectContextMenu(event, kind, name, conn.id, db, view.schema, view.name)"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <!-- 3. 預存程序 (Stored Procedures) -->
                <div class="space-y-0.5">
                  <div
                    @click="toggleFolder(conn.id, db, 'procs')"
                    class="flex items-center space-x-1 px-1.5 py-0.5 rounded cursor-pointer text-dark-400 hover:text-dark-200 hover:bg-dark-750 transition-colors"
                  >
                    <component
                      :is="isFolderExpanded(conn.id, db, 'procs') ? ChevronDown : ChevronRight"
                      class="w-2.5 h-2.5 text-dark-500"
                    />
                    <component
                      :is="isFolderExpanded(conn.id, db, 'procs') ? FolderOpen : Folder"
                      class="w-3 h-3 text-warn"
                    />
                    <span class="font-sans text-dark-200">{{ $t('sidebar.storedProcedures') }}</span>
                    <span class="text-xxs text-dark-500 font-sans">({{ getFilteredProcedures(conn.id, db).length }})</span>
                  </div>

                  <!-- Procedures List -->
                  <div
                    v-if="isFolderExpanded(conn.id, db, 'procs')"
                    class="pl-3.5 border-l border-dark-750 ml-2 space-y-0.5"
                  >
                    <div
                      v-if="getFilteredProcedures(conn.id, db).length === 0"
                      class="py-0.5 px-1.5 text-xxs text-dark-500 italic"
                    >
                      {{ $t('sidebar.noStoredProcedures') }}
                    </div>

                    <div
                      v-else
                      v-for="proc in getFilteredProcedures(conn.id, db)"
                      :key="`${conn.id}:${db}:${proc.schema}.${proc.name}`"
                      :id="`tree-node-${tableKey(conn.id, db, proc.schema, proc.name)}`"
                      @contextmenu.prevent="openContextMenu($event, conn.id, db, proc.schema, proc.name, 'PROCEDURE')"
                      @mouseenter="setHovered(proc.name)"
                      @mouseleave="clearHovered"
                      @dblclick="handleViewDefinition(conn.id, db, proc.schema, proc.name)"
                      :class="[
                        'flex items-center space-x-1 px-1.5 py-0.5 rounded cursor-pointer group transition-all duration-150',
                        activeLocatedKey === tableKey(conn.id, db, proc.schema, proc.name)
                            ? 'bg-dark-750 text-dark-100'
                          : 'hover:bg-dark-750 text-dark-300 hover:text-dark-100'
                      ]"
                      :title="`${proc.schema}.${proc.name} (Stored Procedure)`"
                    >
                      <Cog class="w-3 h-3 text-dark-400 flex-shrink-0" />
                      <span v-if="connectionStore.getDialectFor(conn.id).showSchema" class="text-dark-400 text-xxs flex-shrink-0">{{ proc.schema }}.</span>
                      <span class="truncate flex-1">{{ proc.name }}</span>
                      <span
                        v-if="activeLocatedKey === tableKey(conn.id, db, proc.schema, proc.name)"
                        class="text-xxs px-1.5 py-0.5 bg-dark-750 text-dark-300 border border-dark-700 rounded font-sans flex-shrink-0 ml-1"
                      >
                        {{ $t('sidebar.located') }}
                      </span>
                    </div>
                  </div>
                </div>

                <!-- 4. 函數 (Functions) -->
                <div class="space-y-0.5">
                  <div
                    @click="toggleFolder(conn.id, db, 'funcs')"
                    class="flex items-center space-x-1 px-1.5 py-0.5 rounded cursor-pointer text-dark-400 hover:text-dark-200 hover:bg-dark-750 transition-colors"
                  >
                    <component
                      :is="isFolderExpanded(conn.id, db, 'funcs') ? ChevronDown : ChevronRight"
                      class="w-2.5 h-2.5 text-dark-500"
                    />
                    <component
                      :is="isFolderExpanded(conn.id, db, 'funcs') ? FolderOpen : Folder"
                      class="w-3 h-3 text-dark-400"
                    />
                    <span class="font-sans text-dark-200">{{ $t('sidebar.functions') }}</span>
                    <span class="text-xxs text-dark-500 font-sans">({{ getFilteredFunctions(conn.id, db).length }})</span>
                  </div>

                  <!-- Functions List -->
                  <div
                    v-if="isFolderExpanded(conn.id, db, 'funcs')"
                    class="pl-3.5 border-l border-dark-750 ml-2 space-y-0.5"
                  >
                    <div
                      v-if="getFilteredFunctions(conn.id, db).length === 0"
                      class="py-0.5 px-1.5 text-xxs text-dark-500 italic"
                    >
                      {{ $t('sidebar.noFunctions') }}
                    </div>

                    <div
                      v-else
                      v-for="func in getFilteredFunctions(conn.id, db)"
                      :key="`${conn.id}:${db}:${func.schema}.${func.name}`"
                      :id="`tree-node-${tableKey(conn.id, db, func.schema, func.name)}`"
                      @contextmenu.prevent="openContextMenu($event, conn.id, db, func.schema, func.name, 'FUNCTION')"
                      @mouseenter="setHovered(func.name)"
                      @mouseleave="clearHovered"
                      @dblclick="handleViewDefinition(conn.id, db, func.schema, func.name)"
                      :class="[
                        'flex items-center space-x-1 px-1.5 py-0.5 rounded cursor-pointer group transition-all duration-150',
                        activeLocatedKey === tableKey(conn.id, db, func.schema, func.name)
                            ? 'bg-dark-750 text-dark-100'
                          : 'hover:bg-dark-750 text-dark-300 hover:text-dark-100'
                      ]"
                      :title="`${func.schema}.${func.name} (Function)`"
                    >
                      <Code2 class="w-3 h-3 text-dark-400 flex-shrink-0" />
                      <span v-if="connectionStore.getDialectFor(conn.id).showSchema" class="text-dark-400 text-xxs flex-shrink-0">{{ func.schema }}.</span>
                      <span class="truncate flex-1">{{ func.name }}</span>
                      <span
                        v-if="activeLocatedKey === tableKey(conn.id, db, func.schema, func.name)"
                        class="text-xxs px-1.5 py-0.5 bg-dark-750 text-dark-300 border border-dark-700 rounded font-sans flex-shrink-0 ml-1"
                      >
                        {{ $t('sidebar.located') }}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Draggable Vertical Splitter between Explorer and SQL Files -->
    <ResizableSplitter
      direction="vertical"
      :is-dragging="sqlFolderSplitter.isDragging.value"
      @pointerdown="sqlFolderSplitter.onPointerDown"
      @dblclick="resetFolderSplitter"
    />

    <!-- SQL Files Monitor Section -->
    <SqlFolderExplorer
      :style="{ height: `${sqlFolderSplitter.size.value}px` }"
      class="flex-shrink-0"
    />

    <!-- PrimeVue Context Menus -->
    <SqMenu v-model="objectMenu.isOpen.value" :anchor-rect="objectMenu.rect.value" :items="objectMenuItems" aria-label="物件選單" />
    <SqMenu v-model="connMenu.isOpen.value" :anchor-rect="connMenu.rect.value" :items="connMenuItems" aria-label="連線選單" />
    <SqMenu v-model="dbMenu.isOpen.value" :anchor-rect="dbMenu.rect.value" :items="dbMenuItems" aria-label="資料庫選單" />
    <SqMenu v-model="columnMenu.isOpen.value" :anchor-rect="columnMenu.rect.value" :items="columnMenuItems" aria-label="欄位選單" />
    <SqMenu v-model="explorerObjectMenu.isOpen.value" :anchor-rect="explorerObjectMenu.rect.value" :items="explorerObjectMenuItems" aria-label="約束與索引選單" />
    <ColumnEditorModal
      :open="columnEditor.open"
      :connection-id="columnEditor.connectionId"
      :database="columnEditor.database"
      :schema="columnEditor.schema"
      :table="columnEditor.table"
      :operation="columnEditor.operation"
      :column="columnEditor.column"
      @close="columnEditor.open = false"
      @applied="handleColumnChangeApplied"
    />
    <ExcelTableExportModal
      :open="isExcelTableExportOpen"
      :connection-id="excelTableExportTarget.connectionId"
      :database="excelTableExportTarget.database"
      @close="isExcelTableExportOpen = false"
      @export="handleExportSelectedTables"
    />

    <!-- Export Schema CSV Modal -->
    <ExportSchemaModal
      :is-open="isExportSchemaModalOpen"
      :connection-id="exportSchemaTarget.connId"
      :database="exportSchemaTarget.database"
      :connection-name="exportSchemaTarget.connName"
      @close="isExportSchemaModalOpen = false"
    />

    <!-- Delete Connection Confirm Modal -->
    <ConfirmModal
      :is-open="isDeleteModalOpen"
      :title="$t('sidebar.deleteConnection')"
      :message="$t('sidebar.deleteConnectionConfirm', { name: connToDelete?.name || '' })"
      :confirm-text="$t('common.delete')"
      :cancel-text="$t('common.cancel')"
      :is-danger="true"
      @confirm="confirmDelete"
      @cancel="cancelDelete"
    />

    <div
      v-if="isExcelExporting"
      class="fixed bottom-4 left-4 z-[10020] min-w-[280px] max-w-[420px] rounded-md border border-accent/40 bg-dark-850 px-3 py-2 shadow-overlay"
      role="status"
      aria-live="polite"
    >
      <div class="flex items-center gap-2 text-xs text-dark-200">
        <RotateCw class="w-3.5 h-3.5 text-accent animate-spin" />
        <span>{{ $t('sidebar.excelExportRunning') }}</span>
        <span v-if="excelExportProgress" class="text-dark-400 tabular-nums ml-auto">
          {{ excelExportProgress.current }} / {{ excelExportProgress.total }}
        </span>
      </div>
      <div v-if="excelExportProgress" class="mt-1 text-xxs text-dark-400 truncate">
          {{ excelExportProgress.table }}
          <template v-if="excelExportProgress.rows > 0"> · {{ excelExportProgress.rows.toLocaleString() }} rows</template>
          <template v-if="excelExportProgress.columns > 0"> · {{ excelExportProgress.columns.toLocaleString() }} columns</template>
      </div>
      <div v-if="excelExportProgress" class="mt-1.5 h-1 rounded bg-dark-700 overflow-hidden">
        <div
          class="h-full bg-accent transition-[width] duration-200"
          :style="{ width: `${excelExportProgress.total ? (excelExportProgress.current / excelExportProgress.total) * 100 : 0}%` }"
        />
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, reactive, nextTick, watch, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import SqButton from '@/components/ui/SqButton.vue';
import SqInput from '@/components/ui/SqInput.vue';
import SqSelect from '@/components/ui/SqSelect.vue';
import SqMenu from '@/components/ui/SqMenu.vue';
import { useContextMenu } from '@/composables/useContextMenu';
import SqChip from '@/components/ui/SqChip.vue';
import {
  ArrowUpFromLine,
  ChevronDown,
  ChevronRight,
  CirclePlus,
  Clock,
  Code2,
  Cog,
  Columns,
  Compass,
  Copy,
  Database,
  FileCode,
  FileDown,
  FileEdit,
  FileSpreadsheet,
  FileText,
  Folder,
  FolderOpen,
  History,
  Key,
  List,
  Network,
  Pencil,
  Play,
  Plus,
  PowerOff,
  RefreshCw,
  RotateCw,
  Search,
  Server,
  Settings,
  Table2,
  Trash2,
  X,
  ChevronsUp,
  Wrench,
} from '@/components/icons';
import ConfirmModal from '@/components/common/ConfirmModal.vue';
import ExportSchemaModal from '@/components/modals/ExportSchemaModal.vue';
import ColumnEditorModal from '@/components/modals/ColumnEditorModal.vue';
import ExcelTableExportModal from '@/components/modals/ExcelTableExportModal.vue';
import ResizableSplitter from '@/components/common/ResizableSplitter.vue';
import SqlFolderExplorer from './SqlFolderExplorer.vue';
import ExplorerObjectRows from './ExplorerObjectRows.vue';
import { useSplitter } from '@/composables/useSplitter';
import { useConnectionStore } from '@/stores/connectionStore';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { useSchemaStore } from '@/stores/schemaStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { useTsvImportStore } from '@/stores/tsvImportStore';
import { schemaService } from '@/services/schemaService';
import { excelExportService } from '@/services/excelExportService';

const { t } = useI18n();
import { connectionService } from '@/services/connectionService';
import { wrapIdentifierIfNeeded } from '@/utils/sqlParser';
import { resolveConnectionLabelColor } from '@/utils/connectionColor';
import { generateCreateTableDdl } from '@/utils/ddlGenerator';
import {
  generateConstraintCreateScript,
  generateConstraintDropScript,
  generateIndexCreateScript,
  generateIndexDropScript,
  generateIndexRebuildScript,
  generateIndexReorganizeScript,
  generateTriggerCreateScript,
  generateTriggerDropScript,
} from '@/utils/objectScriptGenerator';
import { generateTableSelectSql } from '@/utils/tableSelectSql';
import {
  generateDeleteTemplate,
  generateInsertTemplate,
  generateUpdateTemplate,
} from '@/utils/tableDmlTemplates';
import { collapseAllTreeNodes } from '@/utils/explorerTreeState';
import {
  buildExplorerFilterIndex,
  explorerDatabaseKey,
  explorerRoutineKey,
  explorerTableKey,
} from '@/utils/explorerFilter';
import type { ExplorerFilterKind } from '@/utils/explorerFilter';
import { useExplorerNodeCopy } from '@/composables/useExplorerNodeCopy';
import {
  loadFilterHistory,
  saveFilterHistory,
  addFilterHistoryItem,
  removeFilterHistoryItem,
  clearFilterHistory,
} from '@/utils/filterHistory';
import type { TableItem, ColumnItem, RoutineItem, TableObjects } from '@/types/schema';
import type { ConnectionProfile } from '@/types/connection';
import type { ColumnChangeOperation } from '@/types/columnChange';
import type { ExcelExportProgress, ExcelExportResult, ExcelTableRef } from '@/types/excelExport';
import type { ExtractedTableIdentifier } from '@/utils/sqlIdentifierExtractor';

const emit = defineEmits<{
  (e: 'open-connection-modal'): void;
  (e: 'edit-connection', profile: ConnectionProfile): void;
  (e: 'duplicate-connection', profile: ConnectionProfile): void;
  (e: 'request-locate-table'): void;
}>();

const connectionStore = useConnectionStore();
const workspaceStore = useWorkspaceStore();
const tsvImportStore = useTsvImportStore();
const schemaStore = useSchemaStore();
const settingsStore = useSettingsStore();

// Explorer 節點複製名稱（hover + Ctrl/Cmd + C）
const { setHovered, clearHovered, copyName } = useExplorerNodeCopy();

const sidebarRootRef = ref<HTMLElement | null>(null);

const STORAGE_FOLDER_SPLITTER_KEY = 'sqlight_sql_folder_splitter_height';
function getSavedFolderSplitterHeight(): number {
  try {
    const saved = localStorage.getItem(STORAGE_FOLDER_SPLITTER_KEY);
    if (saved) {
      const val = parseInt(saved, 10);
      if (!isNaN(val) && val >= 60 && val <= 800) return val;
    }
  } catch {}
  return 220;
}

const sqlFolderSplitter = useSplitter({
  direction: 'vertical',
  initialSize: getSavedFolderSplitterHeight(),
  minSize: 70,
  maxSize: () => {
    const totalH = sidebarRootRef.value?.clientHeight || 600;
    return Math.max(100, totalH - 150);
  },
  reverse: true,
  onResize: (newSize) => {
    try {
      localStorage.setItem(STORAGE_FOLDER_SPLITTER_KEY, String(Math.round(newSize)));
    } catch {}
  },
});

function resetFolderSplitter() {
  sqlFolderSplitter.size.value = 220;
  try {
    localStorage.setItem(STORAGE_FOLDER_SPLITTER_KEY, '220');
  } catch {}
}

/** 連線名稱套用「標籤色彩」設定；未設定時沿用節點原本的文字樣式。 */
function getConnectionNameStyle(conn: ConnectionProfile): Record<string, string> {
  const color = resolveConnectionLabelColor(conn.color?.trim(), settingsStore.colorMode);
  if (!color) return {};
  return { color };
}

function isPendingColumn(colName: string): boolean {
  if (!workspaceStore.pendingColumnToInsert) return false;
  const wrapped = wrapIdentifierIfNeeded(colName, workspaceStore.getTabDialect());
  return (
    workspaceStore.pendingColumnToInsert === wrapped ||
    workspaceStore.pendingColumnToInsert === colName
  );
}

function handleColumnDoubleClick(col: ColumnItem) {
  // The name is inserted into the active editor, so it is quoted for that tab's connection.
  const colText = wrapIdentifierIfNeeded(col.name, workspaceStore.getTabDialect());
  workspaceStore.setPendingColumnToInsert(colText);
  try {
    navigator.clipboard?.writeText(colText);
  } catch (err) {
    // Ignore clipboard access errors
  }
  workspaceStore.showToast(t('sidebar.rememberedColumn', { col: colText }), 'info', 2500);
}

const filterQuery = ref('');
/** The first filter condition: which kind of node the value is compared against. */
const filterKind = ref<ExplorerFilterKind>('all');
const filterKindOptions = computed<Array<{ value: ExplorerFilterKind; label: string }>>(() => [
  { value: 'all', label: t('sidebar.filterKindAll') },
  { value: 'database', label: t('sidebar.filterKindDatabase') },
  { value: 'object', label: t('sidebar.filterKindObject') },
  { value: 'column', label: t('sidebar.filterKindColumn') },
]);
/** The placeholder mirrors the selected kind so the value field always explains its scope. */
const filterPlaceholder = computed(() => {
  switch (filterKind.value) {
    case 'database':
      return t('sidebar.filterPlaceholderDatabase');
    case 'object':
      return t('sidebar.filterPlaceholderObject');
    case 'column':
      return t('sidebar.filterPlaceholderColumn');
    default:
      return t('sidebar.filterPlaceholder');
  }
});
const filterHistory = ref<string[]>(loadFilterHistory());
const isHistoryDropdownOpen = ref(false);
const highlightedHistoryIndex = ref(-1);
const filterContainerRef = ref<HTMLElement | null>(null);
const filterInputRef = ref<HTMLInputElement | null>(null);
const historyListRef = ref<HTMLElement | null>(null);
let debounceRecordTimer: ReturnType<typeof setTimeout> | null = null;

function recordCurrentFilter(query?: string) {
  const target = (query !== undefined ? query : filterQuery.value).trim();
  if (!target) return;
  filterHistory.value = addFilterHistoryItem(filterHistory.value, target);
  saveFilterHistory(filterHistory.value);
}

function clearFilter() {
  filterQuery.value = '';
  isHistoryDropdownOpen.value = false;
  highlightedHistoryIndex.value = -1;
  nextTick(() => {
    filterInputRef.value?.focus();
  });
}

function toggleHistoryDropdown() {
  isHistoryDropdownOpen.value = !isHistoryDropdownOpen.value;
  highlightedHistoryIndex.value = -1;
  if (isHistoryDropdownOpen.value) {
    nextTick(() => {
      filterInputRef.value?.focus();
    });
  }
}

function selectHistoryItem(item: string) {
  filterQuery.value = item;
  recordCurrentFilter(item);
  isHistoryDropdownOpen.value = false;
  highlightedHistoryIndex.value = -1;
  nextTick(() => {
    filterInputRef.value?.focus();
  });
}

function handleRemoveHistoryItem(item: string) {
  filterHistory.value = removeFilterHistoryItem(filterHistory.value, item);
  saveFilterHistory(filterHistory.value);
  if (highlightedHistoryIndex.value >= filterHistory.value.length) {
    highlightedHistoryIndex.value = filterHistory.value.length - 1;
  }
}

function handleClearAllHistory() {
  clearFilterHistory();
  filterHistory.value = [];
  highlightedHistoryIndex.value = -1;
  isHistoryDropdownOpen.value = false;
}

function scrollHighlightedIntoView() {
  nextTick(() => {
    const listEl = historyListRef.value;
    if (!listEl) return;
    const items = listEl.children;
    if (highlightedHistoryIndex.value >= 0 && items[highlightedHistoryIndex.value]) {
      (items[highlightedHistoryIndex.value] as HTMLElement).scrollIntoView({
        block: 'nearest',
      });
    }
  });
}

function handleKeyDown() {
  if (!isHistoryDropdownOpen.value) {
    isHistoryDropdownOpen.value = true;
    highlightedHistoryIndex.value = filterHistory.value.length > 0 ? 0 : -1;
    scrollHighlightedIntoView();
    return;
  }
  if (filterHistory.value.length === 0) return;
  if (highlightedHistoryIndex.value < filterHistory.value.length - 1) {
    highlightedHistoryIndex.value++;
  } else {
    highlightedHistoryIndex.value = 0;
  }
  scrollHighlightedIntoView();
}

function handleKeyUp() {
  if (!isHistoryDropdownOpen.value) return;
  if (filterHistory.value.length === 0) return;
  if (highlightedHistoryIndex.value > 0) {
    highlightedHistoryIndex.value--;
  } else {
    highlightedHistoryIndex.value = filterHistory.value.length - 1;
  }
  scrollHighlightedIntoView();
}

function handleKeyEnter() {
  if (isHistoryDropdownOpen.value && highlightedHistoryIndex.value >= 0) {
    const selected = filterHistory.value[highlightedHistoryIndex.value];
    if (selected) {
      selectHistoryItem(selected);
      return;
    }
  }
  recordCurrentFilter();
  isHistoryDropdownOpen.value = false;
  highlightedHistoryIndex.value = -1;
}

function handleKeyEsc() {
  if (isHistoryDropdownOpen.value) {
    isHistoryDropdownOpen.value = false;
    highlightedHistoryIndex.value = -1;
  } else if (filterQuery.value) {
    clearFilter();
  }
}

function handleInputBlur() {
  if (debounceRecordTimer) {
    clearTimeout(debounceRecordTimer);
    debounceRecordTimer = null;
  }
  recordCurrentFilter();
}

// Debounce record when user pauses typing
watch(filterQuery, (newVal) => {
  if (debounceRecordTimer) {
    clearTimeout(debounceRecordTimer);
    debounceRecordTimer = null;
  }
  const trimmed = (newVal || '').trim();
  if (trimmed.length >= 2) {
    debounceRecordTimer = setTimeout(() => {
      recordCurrentFilter(trimmed);
    }, 1200);
  }
});

// Click outside handling for dropdown
function handleDocumentPointerDown(event: PointerEvent) {
  if (!isHistoryDropdownOpen.value) return;
  const target = event.target as Node | null;
  if (filterContainerRef.value && target && !filterContainerRef.value.contains(target)) {
    isHistoryDropdownOpen.value = false;
    highlightedHistoryIndex.value = -1;
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', handleDocumentPointerDown);
});

onUnmounted(() => {
  document.removeEventListener('pointerdown', handleDocumentPointerDown);
  if (debounceRecordTimer) {
    clearTimeout(debounceRecordTimer);
  }
  if (highlightTimer) {
    clearTimeout(highlightTimer);
  }
});
const isRefreshing = ref(false);
const refreshingConnId = ref<string | null>(null);
const expandedConns = reactive<Record<string, boolean>>({});
const expandedDbs = reactive<Record<string, boolean>>({});
const expandedFolders = reactive<Record<string, boolean>>({});
const expandedTables = reactive<Record<string, boolean>>({});
/**
 * Everything the Explorer knows about one expanded table or view. Columns, constraints, indexes and
 * triggers arrive together from `get_table_objects`, so the tree and the generated script always
 * read the same snapshot.
 */
const tableObjects = reactive<Record<string, TableObjects>>({});
/** De-duplicates repeated expansion/location clicks for the same table while metadata is loading. */
const tableObjectLoads = new Map<string, Promise<TableObjects>>();
/**
 * Identifies what each cached table-objects entry belongs to, so a refresh can re-fetch exactly the
 * nodes that are still expanded without parsing the cache key back apart.
 */
const tableObjectSources = new Map<
  string,
  { connId: string; db: string; schema: string; tableName: string }
>();
/** Bumped on every invalidation so a request started before the refresh cannot repopulate the cache. */
let tableObjectEpoch = 0;
const tablesByDb = schemaStore.tablesByDb;
const loadingTablesByDb = schemaStore.loadingTablesByDb;
const loadingColumns = reactive<Record<string, boolean>>({});
const activeLocatedKey = ref<string | null>(null);
let highlightTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * One pass over the loaded metadata answers every filter question in the tree: which databases
 * remain, which nodes to auto-expand, and which columns matched inside a table.
 */
const filterIndex = computed(() =>
  buildExplorerFilterIndex({
    query: filterQuery.value,
    kind: filterKind.value,
    connections: connectionStore.connections.map((connection) => ({
      id: connection.id,
      name: connection.name,
      databases: connectionStore.getDatabases(connection.id),
    })),
    tablesByDb,
    routinesByDb: schemaStore.routinesByDb,
    schemasByDb: schemaStore.schemasByDb,
    isDatabaseHidden: (name) => settingsStore.isDatabaseHidden(name),
    isTableHidden: (name, schema) => settingsStore.isTableHidden(name, schema),
  })
);

function handleLocateCurrentTable() {
  emit('request-locate-table');
}

function handleCollapseAll() {
  const knownConnectionIds = connectionStore.connections.map((c) => c.id);
  collapseAllTreeNodes(
    {
      expandedConns,
      expandedDbs,
      expandedFolders,
      expandedTables,
    },
    {
      collapseConnections: true,
      knownConnectionIds,
    }
  );

  // If a filter query is active, clear it so nodes aren't forced open by the search
  if (filterQuery.value) {
    filterQuery.value = '';
    isHistoryDropdownOpen.value = false;
    highlightedHistoryIndex.value = -1;
  }

  // Clear any active locate highlight
  if (activeLocatedKey.value) {
    activeLocatedKey.value = null;
  }
}

function isFolderExpanded(connId: string, db: string, folder: 'tables' | 'views' | 'procs' | 'funcs'): boolean {
  if (filterQuery.value.trim()) {
    return true;
  }
  const key = `${connId}:${db}:${folder}`;
  if (expandedFolders[key] === undefined) {
    return folder === 'tables';
  }
  return !!expandedFolders[key];
}

/** While searching, reveal the connections that contain a hit without touching the saved state. */
function isConnectionExpanded(connId: string): boolean {
  return !!expandedConns[connId] || filterIndex.value.expandConnections.has(connId);
}

/** While searching, reveal the databases that contain a matching object. */
function isDatabaseExpanded(connId: string, db: string): boolean {
  return (
    !!expandedDbs[`${connId}:${db}`] ||
    filterIndex.value.expandDatabases.has(explorerDatabaseKey(connId, db))
  );
}

function toggleFolder(connId: string, db: string, folder: 'tables' | 'views' | 'procs' | 'funcs') {
  const key = `${connId}:${db}:${folder}`;
  expandedFolders[key] = !isFolderExpanded(connId, db, folder);
}

function getFilteredDatabases(connId: string): string[] {
  const dbs = connectionStore.getDatabases(connId).filter((db) => {
    if (connectionStore.activeConnectionId === connId && connectionStore.activeDatabase === db) {
      return true;
    }
    return !settingsStore.isDatabaseHidden(db);
  });
  const index = filterIndex.value;
  if (!index.active) return dbs;
  return dbs.filter((db) => index.databases.has(explorerDatabaseKey(connId, db)));
}

function getFilteredTables(connId: string, db: string): TableItem[] {
  const key = `${connId}:${db}`;
  const list = (tablesByDb[key] || []).filter(
    (t) => t.kind === 'BASE TABLE' && !settingsStore.isTableHidden(t.name, t.schema)
  );
  const index = filterIndex.value;
  if (!index.active) return list;
  return list.filter((t) => index.tables.has(explorerTableKey(connId, db, t.schema, t.name)));
}

function getFilteredViews(connId: string, db: string): TableItem[] {
  const key = `${connId}:${db}`;
  const list = (tablesByDb[key] || []).filter((t) => t.kind === 'VIEW');
  const index = filterIndex.value;
  if (!index.active) return list;
  return list.filter((t) => index.tables.has(explorerTableKey(connId, db, t.schema, t.name)));
}

function getFilteredProcedures(connId: string, db: string): RoutineItem[] {
  const key = `${connId}:${db}`;
  const list = (schemaStore.routinesByDb[key] || []).filter((r) => r.kind === 'PROCEDURE');
  const index = filterIndex.value;
  if (!index.active) return list;
  return list.filter((r) => index.procedures.has(explorerRoutineKey(connId, db, r.schema, r.name)));
}

function getFilteredFunctions(connId: string, db: string): RoutineItem[] {
  const key = `${connId}:${db}`;
  const list = (schemaStore.routinesByDb[key] || []).filter((r) => r.kind === 'FUNCTION');
  const index = filterIndex.value;
  if (!index.active) return list;
  return list.filter((r) => index.functions.has(explorerRoutineKey(connId, db, r.schema, r.name)));
}


// Delete connection state
const isDeleteModalOpen = ref(false);
const connToDelete = ref<ConnectionProfile | null>(null);

function handlePromptDelete(conn: ConnectionProfile) {
  connContextMenu.visible = false;
  connToDelete.value = conn;
  isDeleteModalOpen.value = true;
}

async function confirmDelete() {
  if (connToDelete.value) {
    try {
      await connectionStore.deleteConnection(connToDelete.value.id);
    } catch (err) {
      console.error('Failed to delete connection:', err);
    } finally {
      connToDelete.value = null;
      isDeleteModalOpen.value = false;
    }
  }
}

function cancelDelete() {
  connToDelete.value = null;
  isDeleteModalOpen.value = false;
}

// Object Context Menu
const contextMenu = reactive<{
  visible: boolean;
  x: number;
  y: number;
  connId: string;
  database: string;
  schema: string;
  tableName: string;
  objectType: 'TABLE' | 'VIEW' | 'PROCEDURE' | 'FUNCTION';
}>({
  visible: false,
  x: 0,
  y: 0,
  connId: '',
  database: '',
  schema: '',
  tableName: '',
  objectType: 'TABLE',
});

// Connection Context Menu
const connContextMenu = reactive<{
  visible: boolean;
  x: number;
  y: number;
  conn: ConnectionProfile | null;
}>({
  visible: false,
  x: 0,
  y: 0,
  conn: null,
});

onMounted(async () => {
  await connectionStore.loadConnections();
  if (connectionStore.activeConnectionId) {
    expandedConns[connectionStore.activeConnectionId] = true;
    expandedDbs[`${connectionStore.activeConnectionId}:${connectionStore.activeDatabase}`] = true;
    if (connectionStore.status === 'connected') {
      await loadDatabaseTables(connectionStore.activeConnectionId, connectionStore.activeDatabase);
    }
  }
});

async function loadDatabaseTables(connId: string, db: string, force = false) {
  try {
    // Ensure backend session exists without mutating frontend activeConnectionId or activeDatabase
    await connectionService.connect(connId);
    // The schema (columns) is loaded alongside the object lists so autocomplete and the Explorer's
    // column search see the same snapshot, and `force` refreshes all three together.
    await Promise.all([
      schemaStore.loadDatabaseSchema(connId, db, force),
      schemaStore.loadDatabaseTables(connId, db, force),
      schemaStore.loadDatabaseRoutines(connId, db, force),
    ]);
    if (force) {
      invalidateTableObjects(connId, db);
      await reloadExpandedTableObjects(connId, db);
    }
  } catch (err: unknown) {
    console.error(`Failed to load tables for ${connId}:${db}:`, err);
    alert(`載入資料庫 [${db}] 的物件失敗: ${err instanceof Error ? err.message : String(err)}`);
  }
}

async function refreshCurrent() {
  isRefreshing.value = true;
  try {
    await connectionStore.refreshDatabases();
    const connId = connectionStore.activeConnectionId;
    if (!connId || connectionStore.status !== 'connected') return;

    // The header refresh owns the whole Explorer: every database the user has open on this
    // connection is reloaded, not only the one currently selected in the header.
    const targets = connectionStore
      .getDatabases(connId)
      .filter(
        (db) =>
          expandedDbs[`${connId}:${db}`] ||
          filterIndex.value.expandDatabases.has(explorerDatabaseKey(connId, db))
      );
    const activeDb = connectionStore.activeDatabase;
    if (activeDb && !targets.includes(activeDb)) targets.push(activeDb);

    for (const db of targets) {
      await loadDatabaseTables(connId, db, true);
    }
  } catch (err: unknown) {
    console.error('Refresh current failed:', err);
    alert(`重新整理失敗: ${err instanceof Error ? err.message : String(err)}`);
  } finally {
    isRefreshing.value = false;
  }
}

async function handleRefreshConn(conn: ConnectionProfile) {
  connContextMenu.visible = false;
  refreshingConnId.value = conn.id;
  try {
    if (connectionStore.activeConnectionId !== conn.id || connectionStore.status !== 'connected') {
      await connectionStore.connect(conn.id);
      expandedConns[conn.id] = true;
    } else {
      await connectionStore.refreshDatabases(conn.id);
    }

    // Refresh all currently expanded databases for this connection
    const dbs = connectionStore.getDatabases(conn.id);
    for (const db of dbs) {
      if (
        expandedDbs[`${conn.id}:${db}`] ||
        filterIndex.value.expandDatabases.has(explorerDatabaseKey(conn.id, db))
      ) {
        await loadDatabaseTables(conn.id, db, true);
      }
    }
  } catch (err: unknown) {
    console.error('Failed to refresh connection:', err);
    alert(`連線或更新資料庫失敗: ${err instanceof Error ? err.message : String(err)}`);
  } finally {
    refreshingConnId.value = null;
  }
}

function handleEditConn(conn: ConnectionProfile) {
  connContextMenu.visible = false;
  emit('edit-connection', conn);
}

function handleDuplicateConn(conn: ConnectionProfile) {
  connContextMenu.visible = false;
  emit('duplicate-connection', conn);
}

async function handleDisconnect() {
  connContextMenu.visible = false;
  try {
    await connectionStore.disconnect();
  } catch (err) {
    console.warn('Disconnect error:', err);
  }
}

function toggleConnectionExpand(connId: string) {
  expandedConns[connId] = !expandedConns[connId];
}

async function toggleDatabaseExpand(connId: string, db: string) {
  const dbKey = `${connId}:${db}`;
  expandedDbs[dbKey] = !expandedDbs[dbKey];
  if (expandedDbs[dbKey]) {
    await loadDatabaseTables(connId, db);
  }
}

/** Ctrl (or Cmd on macOS) turns a tree click into "open in a new tab". */
function isNewTabClick(event: MouseEvent): boolean {
  return event.ctrlKey || event.metaKey;
}

async function handleDatabaseRowClick(event: MouseEvent, conn: ConnectionProfile, db: string) {
  if (!isNewTabClick(event)) {
    await toggleDatabaseExpand(conn.id, db);
    return;
  }

  event.preventDefault();
  try {
    // Flush a pending tab switch first so its debounce cannot restore the previous database.
    await workspaceStore.ensureActiveTabConnection();
    if (connectionStore.activeConnectionId !== conn.id || connectionStore.status !== 'connected') {
      await connectionStore.connect(conn.id);
    }
    if (connectionStore.activeDatabase !== db) {
      await connectionStore.switchDatabase(db);
    }
    workspaceStore.addSqlTab('', undefined, conn.id, db);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    workspaceStore.showToast(t('sidebar.switchDbFailed', { error: message }), 'error', 3000);
  }
}

function tableKey(connId: string, db: string, schema: string, tableName: string) {
  return explorerTableKey(connId, db, schema, tableName);
}

function isTableExpanded(connId: string, db: string, schema: string, tableName: string) {
  const key = tableKey(connId, db, schema, tableName);
  if (expandedTables[key]) return true;
  // A column hit reveals its parent table so the match is visible without another click.
  const match = filterIndex.value.tables.get(key);
  return !!match && match.columns.size > 0;
}

async function toggleTable(connId: string, db: string, schema: string, tableName: string) {
  const key = tableKey(connId, db, schema, tableName);
  expandedTables[key] = !expandedTables[key];

  if (expandedTables[key] && !tableObjects[key]) {
    loadingColumns[key] = true;
    try {
      await loadTableObjects(connId, db, schema, tableName);
    } catch (err: unknown) {
      console.error('Failed to load table objects:', err);
      alert(`載入物件失敗: ${err instanceof Error ? err.message : String(err)}`);
      expandedTables[key] = false;
    } finally {
      loadingColumns[key] = false;
    }
  }
}

async function handleTableRowClick(
  event: MouseEvent,
  connId: string,
  db: string,
  schema: string,
  tableName: string
) {
  if (!isNewTabClick(event)) {
    await toggleTable(connId, db, schema, tableName);
    return;
  }

  event.preventDefault();
  await openTableData(connId, db, schema, tableName);
}

function loadTableObjects(
  connId: string,
  db: string,
  schema: string,
  tableName: string,
  force = false
): Promise<TableObjects> {
  const key = tableKey(connId, db, schema, tableName);

  if (force) {
    delete tableObjects[key];
    tableObjectLoads.delete(key);
  }

  const cached = tableObjects[key];
  if (cached) return Promise.resolve(cached);
  const pending = tableObjectLoads.get(key);
  if (pending) return pending;

  const epoch = tableObjectEpoch;
  tableObjectSources.set(key, { connId, db, schema, tableName });

  let tracked: Promise<TableObjects>;
  tracked = schemaService
    .getTableObjects(connId, schema, tableName, db)
    .then((objects) => {
      // A refresh invalidated this request while it was in flight; never write the stale snapshot
      // back into the cache.
      if (epoch === tableObjectEpoch) {
        tableObjects[key] = objects;
      }
      return objects;
    })
    .finally(() => {
      if (tableObjectLoads.get(key) === tracked) {
        tableObjectLoads.delete(key);
      }
    });
  tableObjectLoads.set(key, tracked);
  return tracked;
}

/**
 * Drops the cached metadata for one connection (or one database) after an external schema change.
 * Expanded nodes are re-fetched separately by `reloadExpandedTableObjects`.
 */
function invalidateTableObjects(connId: string, db?: string): void {
  tableObjectEpoch += 1;
  const prefix = db ? `${connId}:${db}:` : `${connId}:`;
  for (const key of Object.keys(tableObjects)) {
    if (key.startsWith(prefix)) delete tableObjects[key];
  }
  for (const key of Array.from(tableObjectLoads.keys())) {
    if (key.startsWith(prefix)) tableObjectLoads.delete(key);
  }
}

/** Re-fetches the tables that are currently open so new/removed columns show up immediately. */
async function reloadExpandedTableObjects(connId: string, db?: string): Promise<void> {
  const prefix = db ? `${connId}:${db}:` : `${connId}:`;
  const targets: Array<{
    key: string;
    source: { connId: string; db: string; schema: string; tableName: string };
  }> = [];

  for (const [key, open] of Object.entries(expandedTables)) {
    if (!open || !key.startsWith(prefix)) continue;
    const source = tableObjectSources.get(key);
    if (source) targets.push({ key, source });
  }

  await Promise.allSettled(
    targets.map(async ({ key, source }) => {
      loadingColumns[key] = true;
      try {
        await loadTableObjects(
          source.connId,
          source.db,
          source.schema,
          source.tableName,
          true
        );
      } catch (err) {
        console.warn(`Failed to reload objects for ${key}:`, err);
      } finally {
        loadingColumns[key] = false;
      }
    })
  );
}

function getTableObjects(connId: string, db: string, schema: string, tableName: string) {
  return tableObjects[tableKey(connId, db, schema, tableName)];
}

function getTableColumns(connId: string, db: string, schema: string, tableName: string) {
  return getTableObjects(connId, db, schema, tableName)?.columns ?? [];
}

/**
 * What the Explorer should list under a table: normally the cached table objects, but while a
 * search is active the result comes from the schema snapshot stored in the filter index, so a
 * column hit can be shown even before the node's own metadata request has finished.
 */
function getVisibleColumns(
  connId: string,
  db: string,
  schema: string,
  tableName: string
): ColumnItem[] {
  const index = filterIndex.value;
  if (!index.active) return getTableColumns(connId, db, schema, tableName);

  const key = tableKey(connId, db, schema, tableName);
  const match = index.tables.get(key);
  if (!match) return getTableColumns(connId, db, schema, tableName);

  const schemaColumns = index.schemaColumns.get(key);
  const columns =
    schemaColumns && schemaColumns.length > 0
      ? schemaColumns
      : getTableColumns(connId, db, schema, tableName);

  if (match.allColumns) return columns;
  return columns.filter((column) => match.columns.has(column.name.toLowerCase()));
}

function handleObjectHover(name: string | null) {
  if (name) {
    setHovered(name);
  } else {
    clearHovered();
  }
}

const objectMenu = useContextMenu();
const connMenu = useContextMenu();
const dbMenu = useContextMenu();
const columnMenu = useContextMenu();
const explorerObjectMenu = useContextMenu();

/** The syntax group is collapsed every time the object menu opens. */
const objectSyntaxExpanded = ref(false);

const objectMenuItems = computed(() => {
  const isTable = contextMenu.objectType === 'TABLE';
  const isView = contextMenu.objectType === 'VIEW';
  const isProc = contextMenu.objectType === 'PROCEDURE';
  const isFunc = contextMenu.objectType === 'FUNCTION';
  const dialect = connectionStore.getDialectFor(contextMenu.connId);
  const capabilities = dialect.capabilities;

  const items: any[] = [];

  if (isTable || isView) {
    items.push({
      label: isTable ? t('sidebar.openData') : t('sidebar.openViewData'),
      icon: Table2,
      command: handleOpenData,
    });
    if (capabilities.structureViewer) {
      items.push({
        label: t('sidebar.tableStructure'),
        icon: List,
        command: handleOpenStructure,
      });
    }
  }

  if (isTable) {
    items.push({
      label: t('sidebar.erModel'),
      icon: Network,
      command: () => handleOpenErDiagram(2),
    });
    if (workspaceStore.activeTab?.type === 'er_diagram') {
      items.push({
        label: t('sidebar.addToCurrentEr'),
        icon: CirclePlus,
        command: handleAddToCurrentErDiagram,
      });
    }
    if (capabilities.tsvImport) {
      items.push({
        label: t('sidebar.importTsv'),
        icon: ArrowUpFromLine,
        command: handleTsvImport,
      });
    }

    const syntaxItems = [
      {
        label: t('sidebar.generateSelect'),
        icon: FileEdit,
        nested: true,
        command: handleGenerateSelect,
      },
      {
        label: t('sidebar.generateCreate'),
        icon: FileText,
        nested: true,
        // The CREATE TABLE generator emits T-SQL; other engines ask the server for the DDL.
        command: capabilities.objectScripts
          ? handleGenerateCreateTableDdl
          : () => handleViewDefinition(contextMenu.connId, contextMenu.database, contextMenu.schema, contextMenu.tableName, 'TABLE'),
      },
      {
        label: t('sidebar.generateInsert'),
        icon: Plus,
        nested: true,
        command: () => handleGenerateDmlTemplate('INSERT'),
      },
      {
        label: t('sidebar.generateUpdate'),
        icon: Pencil,
        nested: true,
        command: () => handleGenerateDmlTemplate('UPDATE'),
      },
      {
        label: t('sidebar.generateDelete'),
        icon: Trash2,
        nested: true,
        command: () => handleGenerateDmlTemplate('DELETE'),
      },
    ];

    items.push(
      { separator: true },
      {
        label: t('sidebar.syntaxGroup'),
        icon: Code2,
        keepOpen: true,
        expanded: objectSyntaxExpanded.value,
        command: () => {
          objectSyntaxExpanded.value = !objectSyntaxExpanded.value;
        },
      },
      ...(objectSyntaxExpanded.value ? syntaxItems : [])
    );
  }

  if (isView) {
    items.push(
      { separator: true },
      {
        label: t('sidebar.generateSelect'),
        icon: FileEdit,
        command: handleGenerateSelect,
      },
      {
        label: t('sidebar.viewDefinition'),
        icon: FileCode,
        command: () => handleViewDefinition(contextMenu.connId, contextMenu.database, contextMenu.schema, contextMenu.tableName, contextMenu.objectType),
      }
    );
  }

  if (isProc || isFunc) {
    items.push({
      label: t('sidebar.viewDefinition'),
      icon: FileCode,
      command: () => handleViewDefinition(contextMenu.connId, contextMenu.database, contextMenu.schema, contextMenu.tableName, contextMenu.objectType),
    });
  }
  if (isProc) {
    items.push({
      label: t('sidebar.generateExec'),
      icon: Play,
      command: handleGenerateExec,
    });
  }
  if (isFunc) {
    items.push({
      label: t('sidebar.generateFuncSelect'),
      icon: FileEdit,
      command: handleGenerateFuncSelect,
    });
  }
  return items;
});

const connMenuItems = computed(() => {
  const conn = connContextMenu.conn;
  if (!conn) return [];
  const items: any[] = [
    {
      label: conn.name,
      disabled: true,
    },
    { separator: true },
    {
      label: t('sidebar.refresh'),
      icon: RefreshCw,
      command: () => handleRefreshConn(conn),
    },
    {
      label: t('sidebar.editConnection'),
      icon: Pencil,
      command: () => handleEditConn(conn),
    },
    {
      label: t('sidebar.duplicateConnection'),
      icon: Copy,
      command: () => handleDuplicateConn(conn),
    },
  ];

  if (connectionStore.activeConnectionId === conn.id && connectionStore.status === 'connected') {
    items.push({
      label: t('sidebar.disconnect'),
      icon: PowerOff,
      command: handleDisconnect,
    });
  }

  items.push({ separator: true });
  items.push({
    label: t('sidebar.deleteConnection'),
    icon: Trash2,
    class: '!text-danger',
    command: () => handlePromptDelete(conn),
  });

  return items;
});

const dbContextMenu = reactive<{
  conn: ConnectionProfile | null;
  database: string;
}>({
  conn: null,
  database: '',
});

/** The export group is collapsed every time the menu opens. */
const dbExportExpanded = ref(false);

const isExportSchemaModalOpen = ref(false);
const isExcelExporting = ref(false);
const excelExportProgress = ref<ExcelExportProgress | null>(null);
const isExcelTableExportOpen = ref(false);
const excelTableExportTarget = reactive({ connectionId: '', database: '' });
const exportSchemaTarget = reactive<{
  connId: string;
  database: string;
  connName: string;
}>({
  connId: '',
  database: '',
  connName: '',
});

function openDbContextMenu(event: MouseEvent, conn: ConnectionProfile, db: string) {
  dbContextMenu.conn = conn;
  dbContextMenu.database = db;
  dbExportExpanded.value = false;
  dbMenu.openAt(event);
}

function handleOpenExportSchemaModal(conn: ConnectionProfile, database: string) {
  exportSchemaTarget.connId = conn.id;
  exportSchemaTarget.database = database;
  exportSchemaTarget.connName = conn.name;
  isExportSchemaModalOpen.value = true;
}

const dbMenuItems = computed(() => {
  const conn = dbContextMenu.conn;
  const db = dbContextMenu.database;
  if (!conn || !db) return [];

  const capabilities = connectionStore.getDialectFor(conn.id).capabilities;
  const isCurrentDatabase =
    connectionStore.activeConnectionId === conn.id && connectionStore.activeDatabase === db;

  const exportItems: any[] = [
    ...(capabilities.schemaCsvExport
      ? [{
          label: t('sidebar.exportDbSchemaCsv'),
          icon: FileDown,
          nested: true,
          command: () => handleOpenExportSchemaModal(conn, db),
        }]
      : []),
    {
      label: t('sidebar.exportSelectedTablesExcel'),
      icon: FileSpreadsheet,
      nested: true,
      disabled: isExcelExporting.value,
      command: () => handleOpenTableDataExport(conn, db),
    },
    {
      label: t('sidebar.exportAllTableSchemasExcel'),
      icon: FileDown,
      nested: true,
      disabled: isExcelExporting.value,
      command: () => handleExportSchemaExcel(conn, db),
    },
  ];

  return [
    {
      label: db,
      disabled: true,
    },
    { separator: true },
    {
      label: t('sidebar.setAsCurrentDb'),
      icon: Database,
      disabled: isCurrentDatabase,
      command: async () => {
        try {
          // Flush the tab-switch debounce first: it would otherwise write the previous tab's
          // database back after this switch.
          await workspaceStore.ensureActiveTabConnection();

          if (connectionStore.activeConnectionId !== conn.id) {
            await connectionStore.connect(conn.id);
          }
          await connectionStore.switchDatabase(db);

          // The tab is the source of truth when a query runs, so the chosen database has to be
          // recorded there too or `ensureActiveTabConnection` reverts it on the next execution.
          workspaceStore.updateActiveTabConnection(conn.id, db);
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          workspaceStore.showToast(t('sidebar.switchDbFailed', { error: message }), 'error', 3000);
        }
      },
    },
    {
      label: t('sidebar.refreshObjects'),
      icon: RefreshCw,
      command: () => loadDatabaseTables(conn.id, db, true),
    },
    { separator: true },
    {
      label: t('common.export'),
      icon: FileDown,
      keepOpen: true,
      expanded: dbExportExpanded.value,
      command: () => {
        dbExportExpanded.value = !dbExportExpanded.value;
      },
    },
    ...(dbExportExpanded.value ? exportItems : []),
  ];
});

function handleOpenTableDataExport(conn: ConnectionProfile, database: string) {
  dbMenu.close();
  excelTableExportTarget.connectionId = conn.id;
  excelTableExportTarget.database = database;
  isExcelTableExportOpen.value = true;
}

async function handleExportSelectedTables(tables: ExcelTableRef[]) {
  isExcelTableExportOpen.value = false;
  await runExcelExport(
    () => excelExportService.exportTables(
      excelTableExportTarget.connectionId,
      excelTableExportTarget.database,
      tables,
      (progress) => { excelExportProgress.value = progress; }
    ),
    'tables'
  );
}

async function handleExportSchemaExcel(conn: ConnectionProfile, database: string) {
  dbMenu.close();
  await runExcelExport(
    () => excelExportService.exportSchema(
      conn.id,
      database,
      (progress) => { excelExportProgress.value = progress; }
    ),
    'schema'
  );
}

async function runExcelExport(
  work: () => Promise<ExcelExportResult>,
  mode: 'tables' | 'schema'
) {
  isExcelExporting.value = true;
  excelExportProgress.value = null;
  try {
    const result = await work();
    if (result.canceled) return;
    workspaceStore.showToast(
      t(mode === 'tables' ? 'sidebar.excelTableExportSuccess' : 'sidebar.excelSchemaExportSuccess', {
        tables: result.tableCount,
        columns: result.columnCount.toLocaleString(),
        rows: result.totalRows.toLocaleString(),
      }),
      result.truncatedCount > 0 ? 'warning' : 'success',
      4000
    );
  } catch (err) {
    console.error('Excel export failed:', err);
    workspaceStore.showToast(
      t('sidebar.excelExportFailed', { error: err instanceof Error ? err.message : String(err) }),
      'error',
      5000
    );
  } finally {
    isExcelExporting.value = false;
    excelExportProgress.value = null;
  }
}

// Column Context Menu
const columnContextMenu = reactive<{
  columnName: string;
  column: ColumnItem | null;
  connId: string;
  database: string;
  schema: string;
  table: string;
  editable: boolean;
}>({
  columnName: '',
  column: null,
  connId: '',
  database: '',
  schema: '',
  table: '',
  editable: false,
});

const columnMenuItems = computed(() => {
  const items: any[] = [{
    label: t('sidebar.copyName'),
    icon: Copy,
    command: () => copyName(columnContextMenu.columnName),
  }];
  const canEditColumns =
    connectionStore.getDialectFor(columnContextMenu.connId).capabilities.columnEditor;
  if (columnContextMenu.editable && canEditColumns) {
    items.push(
      { separator: true },
      {
        label: t('columnEditor.alterAction'),
        icon: Pencil,
        command: () => openColumnEditorFromContext('alter', columnContextMenu.column),
      },
      {
        label: t('columnEditor.dropAction'),
        icon: Trash2,
        command: () => openColumnEditorFromContext('drop', columnContextMenu.column),
      }
    );
  }
  return items;
});

function openColumnContextMenu(
  event: MouseEvent,
  col: ColumnItem,
  connId: string,
  database: string,
  schema: string,
  table: string,
  editable: boolean
) {
  columnContextMenu.columnName = col.name;
  columnContextMenu.column = col;
  columnContextMenu.connId = connId;
  columnContextMenu.database = database;
  columnContextMenu.schema = schema;
  columnContextMenu.table = table;
  columnContextMenu.editable = editable;
  columnMenu.openAt(event);
}

const columnEditor = reactive<{
  open: boolean;
  operation: ColumnChangeOperation;
  column: ColumnItem | null;
  connectionId: string;
  database: string;
  schema: string;
  table: string;
}>({
  open: false,
  operation: 'add',
  column: null,
  connectionId: '',
  database: '',
  schema: '',
  table: '',
});

function openColumnEditorFromContext(operation: ColumnChangeOperation, column?: ColumnItem | null) {
  const connId = operation === 'add' ? contextMenu.connId : columnContextMenu.connId;
  const database = operation === 'add' ? contextMenu.database : columnContextMenu.database;
  const schema = operation === 'add' ? contextMenu.schema : columnContextMenu.schema;
  const table = operation === 'add' ? contextMenu.tableName : columnContextMenu.table;
  if (!connId || !database || !schema || !table) return;
  if (operation !== 'add' && !column) return;
  columnEditor.connectionId = connId;
  columnEditor.database = database;
  columnEditor.schema = schema;
  columnEditor.table = table;
  columnEditor.operation = operation;
  columnEditor.column = column ?? null;
  columnEditor.open = true;
  objectMenu.close();
  columnMenu.close();
}

async function handleColumnChangeApplied() {
  const key = tableKey(
    columnEditor.connectionId,
    columnEditor.database,
    columnEditor.schema,
    columnEditor.table
  );
  try {
    // Drop only this table; the other open nodes keep their snapshot.
    tableObjectEpoch += 1;
    delete tableObjects[key];
    tableObjectLoads.delete(key);
    await schemaStore.loadDatabaseSchema(columnEditor.connectionId, columnEditor.database, true);
    await loadTableObjects(
      columnEditor.connectionId,
      columnEditor.database,
      columnEditor.schema,
      columnEditor.table,
      true
    );
  } catch (err) {
    console.warn('Schema change succeeded but the Explorer refresh failed:', err);
    workspaceStore.showToast('欄位已更新，但物件總管重新載入失敗', 'warning', 3000);
  }
  window.dispatchEvent(new CustomEvent('puffsql:schema-changed', {
    detail: {
      connectionId: columnEditor.connectionId,
      database: columnEditor.database,
      schema: columnEditor.schema,
      table: columnEditor.table,
    },
  }));
}

// Constraint / index / trigger context menu: the same "copy name" entry as every other node,
// plus the script the node stands for.
type ExplorerObjectKind = 'constraint' | 'index' | 'trigger';

const explorerObjectContext = reactive<{
  kind: ExplorerObjectKind;
  name: string;
  connId: string;
  database: string;
  schema: string;
  tableName: string;
}>({ kind: 'constraint', name: '', connId: '', database: '', schema: '', tableName: '' });

const explorerObjectMenuItems = computed(() => {
  const items: any[] = [
    {
      label: t('sidebar.copyName'),
      icon: Copy,
      command: () => copyName(explorerObjectContext.name),
    },
    { separator: true },
  ];

  if (explorerObjectContext.kind === 'trigger') {
    items.push({
      label: t('sidebar.viewDefinition'),
      icon: FileCode,
      command: () => handleOpenTriggerDefinition(),
    });
  }

  // The maintenance scripts below are T-SQL; engines without them only get the entries above.
  if (!connectionStore.getDialectFor(explorerObjectContext.connId).capabilities.objectScripts) {
    while (items.length > 0 && items[items.length - 1].separator) items.pop();
    return items;
  }

  items.push({
    label: t('sidebar.scriptCreate'),
    icon: FileText,
    command: () => handleGenerateObjectScript('CREATE'),
  });
  items.push({
    label: t('sidebar.scriptDrop'),
    icon: Trash2,
    command: () => handleGenerateObjectScript('DROP'),
  });

  if (explorerObjectContext.kind === 'index') {
    items.push({ separator: true });
    items.push({
      label: t('sidebar.indexRebuild'),
      icon: RefreshCw,
      command: () => handleGenerateIndexMaintenance('REBUILD'),
    });
    items.push({
      label: t('sidebar.indexReorganize'),
      icon: Wrench,
      command: () => handleGenerateIndexMaintenance('REORGANIZE'),
    });
  }

  return items;
});

function openExplorerObjectContextMenu(
  event: MouseEvent,
  kind: ExplorerObjectKind,
  name: string,
  connId: string,
  db: string,
  schema: string,
  tableName: string
) {
  explorerObjectContext.kind = kind;
  explorerObjectContext.name = name;
  explorerObjectContext.connId = connId;
  explorerObjectContext.database = db;
  explorerObjectContext.schema = schema;
  explorerObjectContext.tableName = tableName;
  explorerObjectMenu.openAt(event);
}

/** The payload the tree and the scripts share; fetched on first use and then reused. */
async function ensureTableObjects(
  connId: string,
  database: string,
  schema: string,
  tableName: string
): Promise<TableObjects> {
  const key = tableKey(connId, database, schema, tableName);
  const cached = tableObjects[key];
  if (cached) return cached;

  const loaded = await loadTableObjects(connId, database, schema, tableName);
  return loaded;
}

function openObjectScriptTab(script: string, fileName: string, objectName: string) {
  workspaceStore.addSqlTab(script, fileName);
  workspaceStore.showToast(t('sidebar.generatedObjectScript', { name: objectName }), 'success', 2500);
}

async function handleGenerateObjectScript(action: 'CREATE' | 'DROP') {
  const { connId, database, schema, tableName, kind, name } = explorerObjectContext;
  explorerObjectMenu.close();

  let objects: TableObjects;
  try {
    objects = await ensureTableObjects(connId, database, schema, tableName);
  } catch (err) {
    console.error('Failed to load table objects for the object script:', err);
    workspaceStore.showToast(t('sidebar.objectScriptFailed'), 'error', 3000);
    return;
  }

  const options = { schema, table: tableName };
  const save = (sql: string | null, fileName: string) => {
    if (!sql) {
      workspaceStore.showToast(t('sidebar.objectScriptFailed'), 'error', 3000);
      return;
    }
    openObjectScriptTab(sql, fileName, name);
  };

  if (kind === 'index') {
    const index = objects.indexes.find((item) => item.name === name);
    if (!index) return save(null, '');
    save(
      action === 'CREATE' ? generateIndexCreateScript(index, options) : generateIndexDropScript(index, options),
      `${name}_${action.toLowerCase()}.sql`
    );
  } else if (kind === 'constraint') {
    const constraint = objects.constraints.find((item) => item.name === name);
    if (!constraint) return save(null, '');
    save(
      action === 'CREATE'
        ? generateConstraintCreateScript(constraint, options)
        : generateConstraintDropScript(constraint.name, options),
      `${name}_${action.toLowerCase()}.sql`
    );
  } else {
    const trigger = objects.triggers.find((item) => item.name === name);
    if (!trigger) return save(null, '');
    save(
      action === 'CREATE'
        ? generateTriggerCreateScript(trigger, options)
        : generateTriggerDropScript(trigger.name, options),
      `${name}_${action.toLowerCase()}.sql`
    );
  }
}

async function handleGenerateIndexMaintenance(action: 'REBUILD' | 'REORGANIZE') {
  const { schema, tableName, name } = explorerObjectContext;
  explorerObjectMenu.close();

  const options = { schema, table: tableName };
  const sql = action === 'REBUILD'
    ? generateIndexRebuildScript(name, options)
    : generateIndexReorganizeScript(name, options);
  openObjectScriptTab(sql, `${name}_${action.toLowerCase()}.sql`, name);
}

async function handleOpenTriggerDefinition() {
  const { connId, database, schema, tableName, name } = explorerObjectContext;
  explorerObjectMenu.close();

  // The payload already carries the definition, so the extra round trip is only for the case where
  // the server refused to hand it over (encrypted object, missing VIEW DEFINITION).
  const definition = tableObjects[tableKey(connId, database, schema, tableName)]?.triggers.find(
    (item) => item.name === name
  )?.definition;
  if (definition) {
    workspaceStore.addSqlTab(definition, `${schema}.${name}.sql`);
    workspaceStore.showToast(t('sidebar.loadedSqlDef', { schema, name }), 'success', 2500);
    return;
  }
  await handleViewDefinition(connId, database, schema, name);
}

/** Double-click: a trigger opens its definition, a constraint or index goes straight to its script. */
async function handleExplorerObjectOpen(
  kind: ExplorerObjectKind,
  name: string,
  connId: string,
  db: string,
  schema: string,
  tableName: string
) {
  explorerObjectContext.kind = kind;
  explorerObjectContext.name = name;
  explorerObjectContext.connId = connId;
  explorerObjectContext.database = db;
  explorerObjectContext.schema = schema;
  explorerObjectContext.tableName = tableName;

  if (kind === 'trigger') {
    await handleOpenTriggerDefinition();
    return;
  }
  await handleGenerateObjectScript('CREATE');
}

function openContextMenu(
  event: MouseEvent,
  connId: string,
  db: string,
  schema: string,
  tableName: string,
  objectType: 'TABLE' | 'VIEW' | 'PROCEDURE' | 'FUNCTION' = 'TABLE'
) {
  contextMenu.connId = connId;
  contextMenu.database = db;
  contextMenu.schema = schema;
  contextMenu.tableName = tableName;
  contextMenu.objectType = objectType;
  objectSyntaxExpanded.value = false;
  objectMenu.openAt(event);
}

function openConnContextMenu(event: MouseEvent, conn: ConnectionProfile) {
  connContextMenu.conn = conn;
  connMenu.openAt(event);
}

async function openTableData(
  connId: string,
  db: string,
  schema: string,
  tableName: string
) {
  try {
    await workspaceStore.ensureActiveTabConnection();
    if (connectionStore.activeConnectionId !== connId || connectionStore.status !== 'connected') {
      await connectionStore.connect(connId);
    }
    if (connectionStore.activeDatabase !== db) {
      await connectionStore.switchDatabase(db);
    }
    workspaceStore.addTableDataTab(schema, tableName, connId, db);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    workspaceStore.showToast(t('sidebar.openDataFailed', { error: message }), 'error', 3000);
  }
}

async function handleOpenData() {
  await openTableData(
    contextMenu.connId,
    contextMenu.database,
    contextMenu.schema,
    contextMenu.tableName
  );
  contextMenu.visible = false;
}

async function handleOpenStructure() {
  if (contextMenu.connId && connectionStore.activeConnectionId !== contextMenu.connId) {
    try {
      await connectionStore.connect(contextMenu.connId);
    } catch (e) {
      console.warn('Connect failed:', e);
    }
  }
  if (contextMenu.database && connectionStore.activeDatabase !== contextMenu.database) {
    try {
      await connectionStore.switchDatabase(contextMenu.database);
    } catch (e) {
      console.warn('Switch DB failed:', e);
    }
  }
  workspaceStore.addTableStructureTab(
    contextMenu.schema,
    contextMenu.tableName,
    contextMenu.connId,
    contextMenu.database
  );
  contextMenu.visible = false;
}

function handleTableDragStart(e: DragEvent, connId: string, db: string, schema: string, table: string) {
  if (!e.dataTransfer) return;
  const sql = generateTableSelectSql(schema, table, connectionStore.getDialectFor(connId));
  e.dataTransfer.setData(
    'application/sqlight-table',
    JSON.stringify({ connId, db, schema, table, sql })
  );
  e.dataTransfer.setData('text/plain', sql);
  e.dataTransfer.effectAllowed = 'copyMove';
}

async function handleOpenErDiagram(depth: 1 | 2 = 2) {
  if (contextMenu.connId && connectionStore.activeConnectionId !== contextMenu.connId) {
    try {
      await connectionStore.connect(contextMenu.connId);
    } catch (e) {
      console.warn('Connect failed:', e);
    }
  }
  if (contextMenu.database && connectionStore.activeDatabase !== contextMenu.database) {
    try {
      await connectionStore.switchDatabase(contextMenu.database);
    } catch (e) {
      console.warn('Switch DB failed:', e);
    }
  }

  workspaceStore.addErDiagramTab({
    rootSchema: contextMenu.schema,
    rootTable: contextMenu.tableName,
    depth,
    connectionId: contextMenu.connId,
    database: contextMenu.database,
  });
  contextMenu.visible = false;
}

function handleAddToCurrentErDiagram() {
  window.dispatchEvent(
    new CustomEvent('sqlight:add-table-to-er', {
      detail: {
        schema: contextMenu.schema,
        table: contextMenu.tableName,
        connId: contextMenu.connId,
        database: contextMenu.database,
      },
    })
  );
  contextMenu.visible = false;
}

async function handleGenerateSelect() {
  if (contextMenu.connId && connectionStore.activeConnectionId !== contextMenu.connId) {
    try {
      await connectionStore.connect(contextMenu.connId);
    } catch (e) {
      console.warn('Connect failed:', e);
    }
  }
  if (contextMenu.database && connectionStore.activeDatabase !== contextMenu.database) {
    try {
      await connectionStore.switchDatabase(contextMenu.database);
    } catch (e) {
      console.warn('Switch DB failed:', e);
    }
  }
  const sql = generateTableSelectSql(
    contextMenu.schema,
    contextMenu.tableName,
    connectionStore.getDialectFor(contextMenu.connId)
  );
  workspaceStore.addSqlTab(
    sql,
    `${contextMenu.tableName}.sql`,
    contextMenu.connId,
    contextMenu.database
  );
  contextMenu.visible = false;
}

async function handleTsvImport() {
  const { connId, database, schema, tableName } = contextMenu;
  if (!connId || !database || !schema || !tableName) return;
  const connection = connectionStore.getConnectionById(connId);
  await tsvImportStore.open({
    connId,
    connectionName: connection?.name,
    database,
    schema,
    table: tableName,
  });
}

type DmlTemplateKind = 'INSERT' | 'UPDATE' | 'DELETE';

async function handleGenerateDmlTemplate(kind: DmlTemplateKind) {
  const { connId, database, schema, tableName } = contextMenu;
  if (!connId || !database || !schema || !tableName) return;

  try {
    const objects = await ensureTableObjects(connId, database, schema, tableName);
    if (objects.columns.length === 0) {
      throw new Error('找不到資料表欄位');
    }

    const params = {
      tableName,
      schema,
      database,
      columns: objects.columns.map((column) => ({
        name: column.name,
        dataType: column.dataType,
        isPrimaryKey: column.isPrimaryKey,
        isIdentity: column.isIdentity,
        isComputed: column.isComputed,
        isRowVersion: column.isRowVersion,
      })),
      primaryKeyColumns: objects.columns.filter((column) => column.isPrimaryKey).map((column) => column.name),
      dialect: connectionStore.getDialectFor(connId),
    };

    const sql =
      kind === 'INSERT'
        ? generateInsertTemplate(params)
        : kind === 'UPDATE'
          ? generateUpdateTemplate(params)
          : generateDeleteTemplate(params);

    workspaceStore.addSqlTab(sql, `${kind}_${tableName}.sql`, connId, database);
    workspaceStore.showToast(
      t('sidebar.generatedDmlTemplate', { kind, table: tableName }),
      'success',
      2500
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    workspaceStore.showToast(t('sidebar.generateDmlFailed', { error: message }), 'error', 3000);
  }
  contextMenu.visible = false;
}

async function handleGenerateCreateTableDdl() {
  const { connId, database, schema, tableName } = contextMenu;

  let objects: TableObjects | undefined;
  try {
    objects = await ensureTableObjects(connId, database, schema, tableName);
  } catch (err) {
    console.error('Failed to get table objects for DDL:', err);
  }

  const ddl = generateCreateTableDdl({
    tableName,
    schema,
    database,
    columns: objects?.columns ?? [],
    constraints: objects?.constraints,
    indexes: objects?.indexes,
    triggers: objects?.triggers,
  });

  workspaceStore.addSqlTab(ddl, `${tableName}_ddl.sql`);
  workspaceStore.showToast(t('sidebar.generatedCreateTable', { schema, table: tableName }), 'success', 2500);
  contextMenu.visible = false;
}

async function handleViewDefinition(
  connId: string,
  database: string,
  schema: string,
  name: string,
  kind?: 'TABLE' | 'VIEW' | 'PROCEDURE' | 'FUNCTION'
) {
  try {
    if (connectionStore.activeConnectionId !== connId) {
      await connectionStore.connect(connId);
    }
    const dialect = connectionStore.getDialectFor(connId);
    const def = await schemaStore.getObjectDefinition(connId, database, schema, name, kind);
    if (def) {
      workspaceStore.addSqlTab(def, `${schema}.${name}.sql`);
      workspaceStore.showToast(t('sidebar.loadedSqlDef', { schema, name }), 'success', 2500);
    } else if (dialect.engine !== 'mssql') {
      workspaceStore.addSqlTab(
        dialect.definitionSql(database, schema, name, kind ?? 'PROCEDURE') + '\n',
        `${name}.sql`
      );
      workspaceStore.showToast(t('sidebar.cannotReadDef'), 'info', 2500);
    } else {
      const fallback = `-- 提示：未能直接讀取到 OBJECT_DEFINITION（可能為加密物件或缺少 VIEW DEFINITION 權限）
USE [${database}];
GO

SELECT OBJECT_DEFINITION(OBJECT_ID(N'[${schema}].[${name}]')) AS [Definition];
GO
`;
      workspaceStore.addSqlTab(fallback, `${schema}.${name}.sql`);
      workspaceStore.showToast(t('sidebar.cannotReadDef'), 'info', 2500);
    }
  } catch (err) {
    console.error('Failed to load object definition:', err);
  }
  contextMenu.visible = false;
}

function handleGenerateExec() {
  const { database, schema, tableName } = contextMenu;
  const dialect = connectionStore.getDialectFor(contextMenu.connId);
  if (dialect.engine !== 'mssql') {
    workspaceStore.addSqlTab(dialect.callProcedureSql(database, schema, tableName), `CALL_${tableName}.sql`);
    workspaceStore.showToast(t('sidebar.generatedExecTemplate', { schema, table: tableName }), 'success', 2500);
    contextMenu.visible = false;
    return;
  }
  const sql = `-- ============================================================
-- 執行預存程序: [${schema}].[${tableName}]
-- 產生時間: ${new Date().toLocaleString()}
-- ============================================================
USE [${database}];
GO

DECLARE @RC int;
-- TODO: 如有參數請在此宣告與傳入：
-- DECLARE @Param1 int;

EXECUTE @RC = [${schema}].[${tableName}]
  -- @Param1 = @Param1
;

SELECT @RC AS [Return Code];
GO
`;
  workspaceStore.addSqlTab(sql, `EXEC_${tableName}.sql`);
  workspaceStore.showToast(t('sidebar.generatedExecTemplate', { schema, table: tableName }), 'success', 2500);
  contextMenu.visible = false;
}

function handleGenerateFuncSelect() {
  const { database, schema, tableName } = contextMenu;
  const dialect = connectionStore.getDialectFor(contextMenu.connId);
  if (dialect.engine !== 'mssql') {
    workspaceStore.addSqlTab(dialect.callFunctionSql(database, schema, tableName), `SELECT_${tableName}.sql`);
    workspaceStore.showToast(t('sidebar.generatedFuncTemplate', { schema, table: tableName }), 'success', 2500);
    contextMenu.visible = false;
    return;
  }
  const sql = `-- ============================================================
-- 呼叫函數: [${schema}].[${tableName}]
-- 產生時間: ${new Date().toLocaleString()}
-- ============================================================
USE [${database}];
GO

-- 若為純量函數 (Scalar Function):
SELECT [${schema}].[${tableName}]() AS [Result];

-- 若為資料表值函數 (Table-valued Function):
-- SELECT * FROM [${schema}].[${tableName}]();
GO
`;
  workspaceStore.addSqlTab(sql, `SELECT_${tableName}.sql`);
  workspaceStore.showToast(t('sidebar.generatedFuncTemplate', { schema, table: tableName }), 'success', 2500);
  contextMenu.visible = false;
}

async function locateTable(options: ExtractedTableIdentifier & { database?: string; connectionId?: string }) {
  const targetConnId =
    options.connectionId ||
    workspaceStore.activeTab?.connectionId ||
    connectionStore.activeConnectionId;

  if (!targetConnId) {
    workspaceStore.showToast(t('sidebar.noConnCannotLocate'), 'warning', 2500);
    return;
  }

  const targetDb =
    options.database ||
    workspaceStore.activeTab?.database ||
    connectionStore.activeDatabase ||
    connectionStore.getDialectFor(targetConnId).fallbackDatabase;

  // Ensure connection is active
  if (connectionStore.activeConnectionId !== targetConnId || connectionStore.status !== 'connected') {
    try {
      await connectionStore.connect(targetConnId);
    } catch (err: unknown) {
      workspaceStore.showToast(
        t('sidebar.connFailed', { error: err instanceof Error ? err.message : String(err) }),
        'error',
        3000
      );
      return;
    }
  }

  // Ensure database tables and routines are loaded
  const dbKey = `${targetConnId}:${targetDb}`;
  if (!tablesByDb[dbKey] || tablesByDb[dbKey].length === 0) {
    await loadDatabaseTables(targetConnId, targetDb);
  }

  const allTables = tablesByDb[dbKey] || [];
  const lowerTable = options.table.toLowerCase();
  const lowerSchema = options.schema?.toLowerCase();

  let matchedType: 'TABLE' | 'VIEW' | 'PROCEDURE' | 'FUNCTION' = 'TABLE';
  let matchedSchema = '';
  let matchedName = '';

  // 1. Search in BASE TABLE
  const matchedTable = allTables.find((t) => {
    if (t.kind !== 'BASE TABLE') return false;
    if (lowerSchema) {
      return t.schema.toLowerCase() === lowerSchema && t.name.toLowerCase() === lowerTable;
    }
    return t.name.toLowerCase() === lowerTable;
  });

  if (matchedTable) {
    matchedType = 'TABLE';
    matchedSchema = matchedTable.schema;
    matchedName = matchedTable.name;
  } else {
    // 2. Search in VIEW
    const matchedView = allTables.find((t) => {
      if (t.kind !== 'VIEW') return false;
      if (lowerSchema) {
        return t.schema.toLowerCase() === lowerSchema && t.name.toLowerCase() === lowerTable;
      }
      return t.name.toLowerCase() === lowerTable;
    });

    if (matchedView) {
      matchedType = 'VIEW';
      matchedSchema = matchedView.schema;
      matchedName = matchedView.name;
    } else {
      // 3. Search in ROUTINES (Procedures / Functions) as a helpful fallback
      const routines = schemaStore.routinesByDb[dbKey] || [];
      const matchedRoutine = routines.find((r) => {
        if (lowerSchema) {
          return r.schema.toLowerCase() === lowerSchema && r.name.toLowerCase() === lowerTable;
        }
        return r.name.toLowerCase() === lowerTable;
      });

      if (matchedRoutine) {
        matchedType = matchedRoutine.kind === 'PROCEDURE' ? 'PROCEDURE' : 'FUNCTION';
        matchedSchema = matchedRoutine.schema;
        matchedName = matchedRoutine.name;
      }
    }
  }

  if (!matchedName) {
    const displayTarget = options.schema ? `${options.schema}.${options.table}` : options.table;
    workspaceStore.showToast(
      t('sidebar.objectNotFoundInDb', { db: targetDb, target: displayTarget }),
      'warning',
      3000
    );
    return;
  }

  const targetKey = tableKey(targetConnId, targetDb, matchedSchema, matchedName);
  const routineKey = explorerRoutineKey(targetConnId, targetDb, matchedSchema, matchedName);

  // If a filter is currently active and hides this matched object, clear the filter
  if (filterQuery.value.trim()) {
    const visibleByFilter =
      filterIndex.value.tables.has(targetKey) ||
      filterIndex.value.procedures.has(routineKey) ||
      filterIndex.value.functions.has(routineKey);
    if (!visibleByFilter) {
      const q = filterQuery.value.trim().toLowerCase();
      if (!matchedName.toLowerCase().includes(q) && !matchedSchema.toLowerCase().includes(q)) {
        filterQuery.value = '';
      }
    }
  }

  // Expand parent Connection and Database
  expandedConns[targetConnId] = true;
  expandedDbs[`${targetConnId}:${targetDb}`] = true;

  // Expand folder according to matched type
  if (matchedType === 'TABLE') {
    expandedFolders[`${targetConnId}:${targetDb}:tables`] = true;
  } else if (matchedType === 'VIEW') {
    expandedFolders[`${targetConnId}:${targetDb}:views`] = true;
  } else if (matchedType === 'PROCEDURE') {
    expandedFolders[`${targetConnId}:${targetDb}:procs`] = true;
  } else if (matchedType === 'FUNCTION') {
    expandedFolders[`${targetConnId}:${targetDb}:funcs`] = true;
  }

  // If table or view, expand it and load columns if not loaded
  if (matchedType === 'TABLE' || matchedType === 'VIEW') {
    expandedTables[targetKey] = true;
    if (!tableObjects[targetKey]) {
      loadingColumns[targetKey] = true;
      loadTableObjects(targetConnId, targetDb, matchedSchema, matchedName)
        .catch((err) => {
          console.warn('Failed to load objects for located table:', err);
        })
        .finally(() => {
          loadingColumns[targetKey] = false;
        });
    }
  }

  // Set highlight
  activeLocatedKey.value = targetKey;

  // Scroll into view
  await nextTick();
  setTimeout(() => {
    const el = document.getElementById(`tree-node-${targetKey}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, 60);

  // Reset highlight after 3.5s
  if (highlightTimer) clearTimeout(highlightTimer);
  highlightTimer = setTimeout(() => {
    if (activeLocatedKey.value === targetKey) {
      activeLocatedKey.value = null;
    }
  }, 3500);

  const typeDesc =
    matchedType === 'TABLE' ? t('sidebar.tables') :
    matchedType === 'VIEW' ? t('sidebar.views') :
    matchedType === 'PROCEDURE' ? t('sidebar.storedProcedures') : t('sidebar.functions');

  workspaceStore.showToast(
    t('sidebar.locatedObject', { type: typeDesc, schema: matchedSchema, name: matchedName }),
    'success',
    2500
  );
}

defineExpose({
  locateTable,
  collapseAll: handleCollapseAll,
});
</script>
