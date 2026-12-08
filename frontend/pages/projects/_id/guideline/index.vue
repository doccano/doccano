<template>
  <editor
    ref="toastuiEditor"
    :initial-value="project.guideline"
    :options="editorOptions"
    preview-style="vertical"
    height="inherit"
    @change="updateProject"
  />
</template>

<script>
import '@/assets/style/editor.css'
import { Editor } from '@toast-ui/vue-editor'
import _ from 'lodash'
import '@toast-ui/editor/dist/toastui-editor.css'
import '@toast-ui/editor/dist/i18n/de-de'
import '@toast-ui/editor/dist/i18n/fr-fr'
import '@toast-ui/editor/dist/i18n/zh-cn'

export default {
  components: {
    Editor
  },

  layout: 'project',

  middleware: ['check-auth', 'auth', 'setCurrentProject', 'isProjectAdmin'],

  validate({ params }) {
    return /^\d+$/.test(params.id)
  },

  data() {
    return {
      editorOptions: {
        language: this.$t('toastui.localeCode')
      },
      project: {},
      mounted: false
    }
  },

  async mounted() {
    const projectId = this.$route.params.id
    this.project = await this.$services.project.findById(projectId)
    this.$refs.toastuiEditor.invoke('setMarkdown', this.project.guideline)
    this.mounted = true
  },

  methods: {
    updateProject: _.debounce(function () {
      if (this.mounted) {
        this.project.guideline = this.$refs.toastuiEditor.invoke('getMarkdown')
        this.$services.project.update(this.$route.params.id, this.project)
      }
    }, 1000)
  }
}
</script>

<style>
.toastui-editor-md-container .ProseMirror,
.toastui-editor-contents {
  font-size: 20px;
}
</style>
