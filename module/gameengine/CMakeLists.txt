##########################################################################################
#                                                                                        #
# GameEngine module for OpenSpace                                                        #
#                                                                                        #
# Copyright (c) 2026 OpenNova contributors                                               #
# SPDX-License-Identifier: MIT                                                           #
#                                                                                        #
##########################################################################################

include(${PROJECT_SOURCE_DIR}/support/cmake/module_definition.cmake)

set(HEADER_FILES
  gameenginemodule.h
)
source_group("Header Files" FILES ${HEADER_FILES})

set(SOURCE_FILES
  gameenginemodule.cpp
)
source_group("Source Files" FILES ${SOURCE_FILES})

create_new_module(
  "GameEngine"
  gameengine_module
  ${HEADER_FILES} ${SOURCE_FILES}
)
